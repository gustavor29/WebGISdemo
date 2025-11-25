// ================================================
// Archivo: cargarCapas.js
// v5.1 - Integración soporte tiles TMS (sin cambiar arquitectura)
// ================================================
function cargarCapas(map, baseMaps) {
    // --- Variables de estado ---
    let controlCapas = null;
    let activeVectorLayers = {};
    let layerMetadataStore = {};
    let tilesActivos = {};           // { "tile_<id>": L.TileLayer }
    let tilesErrorCount = {};        // { "tile_<id>": nErrores }
    let controlContainer = null; // Declarado en scope superior
    const maxTiles = 10;

    // --- CONFIG: ajustar según servidor (base URL donde se sirven los tiles) ---
    const TILES_BASE_URL = '/tiles/'; // <-- usa http://localhost:3000/tiles/...

    console.log("[cargarCapas] Iniciando carga...");

    // --- Constantes de Estilo ---
    const COLORES_ESTILO = { 
        INDICE_TOPO: { fillColor: '#808080', fillOpacity: 0.1, color: '#696969', weight: 2, opacity: 1 },
        LIMITE_ESTADO: { fillColor: '#FFA500', fillOpacity: 0.1, color: '#FF8C00', weight: 2, opacity: 1 },
        INDICE_CREOLE: { fillColor: '#800080', fillOpacity: 0.1, color: '#6A0DAD', weight: 2, opacity: 1 },
        FAULTS: { color: "red", weight: 2, fillOpacity: 0, opacity: 1 },
        DEFAULT: { fillColor: '#E0E0E0', fillOpacity: 0.1, color: '#555555', weight: 1, opacity: 1 },
        PUNTOS: { radius: 5, color: "#333333", weight: 1, opacity: 1, fillOpacity: 0.8},
        INDICE_HOVER: { weight: 4, color: '#FFFF00', fillOpacity: 0.2 },
        INDICE_ACTIVO: { weight: 3, color: 'green', fillOpacity: 0.2 },
        INDICE_INACTIVO_VISTO: { weight: 2, color: '#FF8C00', fillOpacity: 0.15 }
    };

    // --- Petición Fetch ---
    fetch("/api/capas")
        .then(response => {
            if (!response.ok) throw new Error(`[cargarCapas] API Error: ${response.status} ${response.statusText}`);
            return response.json();
        })
        .then(data => {
            console.log("[cargarCapas] RECIBIDO DE /api/capas:", data);

            // --- 1. Construcción de baseTree ---
            const baseTree = { label: "Base Maps", children: [] };
            if (baseMaps && typeof baseMaps === 'object' && Object.keys(baseMaps).length > 0) {
                baseTree.children = Object.keys(baseMaps).map(nombre => ({ label: nombre, layer: baseMaps[nombre], radioGroup: "MapasBase" }));
            } else { console.warn("[cargarCapas] baseMaps vacío."); }

            // --- 2. Construcción de overlaysTree ---
            layerMetadataStore = {};
            let overlaysTree = { label: "Layers", selectAllCheckbox: false, children: [] };

            if (data && typeof data === 'object' && Object.keys(data).length > 0) {
                Object.keys(data).forEach((categoria, indexCategoria) => {
                    if (data[categoria]?.vector) {
                        const categoryId = `cat_${indexCategoria}`;
                        const categoriaNode = { label: categoria, selectAllCheckbox: true, children: [], categoryId: categoryId };
                        if (Array.isArray(data[categoria].vector) && data[categoria].vector.length > 0) {
                            data[categoria].vector.forEach((capaMeta, indexCapa) => {
                                if (capaMeta?.nombre && capaMeta?.ruta) {
                                    const layerId = `${categoryId}_vec_${indexCapa}`;
                                    const metadataToStore = {
                                        nombre: capaMeta.nombre, url: capaMeta.ruta, tipo: 'vector', 
                                        formato: capaMeta.formato || 'geojson',
                                        categoria: categoria,
                                        esIndice: capaMeta.tipo === "indice",
                                        areaIndice: capaMeta.tipo === "indice" ? (capaMeta.nombre.includes("H19") ? "H19" : capaMeta.nombre.includes("H20") ? "H20" : "H18") : null,
                                        estiloEspecial: (capaMeta.nombre === "Faults" || capaMeta.nombre === "Geology") ? capaMeta.nombre : null,
                                        parentId: categoryId
                                    };
                                    console.log(`[cargarCapas] Guardando metadata para ${layerId} ('${metadataToStore.nombre}'):`, metadataToStore); 
                                    
                                    layerMetadataStore[layerId] = metadataToStore; 
                                    categoriaNode.children.push({ label: capaMeta.nombre, layer: L.featureGroup(), layerId: layerId });
                                } else { console.warn(`[cargarCapas] Vector inválido en ${categoria}:`, capaMeta); }
                            });
                        }
                        if (categoriaNode.children.length > 0) { overlaysTree.children.push(categoriaNode); }
                        else { console.log(`[cargarCapas] Omitiendo categoría sin vectores válidos: ${categoria}`); }
                    } else { console.warn(`[cargarCapas] Categoría inválida o sin array 'vector': ${categoria}`); }
                });
            } else { console.warn("[cargarCapas] Datos API vacíos/inválidos."); }
            console.log("[cargarCapas] ESTRUCTURA overlaysTree FINAL:", overlaysTree);
            console.log("[cargarCapas] Contenido FINAL de layerMetadataStore:", JSON.stringify(layerMetadataStore, null, 2));

            // --- 3. Crear el Control de Capas ---
            if (controlCapas) { try { map.removeControl(controlCapas); } catch (e) { /* ignore */ } }
            try {
                controlCapas = L.control.layers.tree(baseTree, overlaysTree, {
                    collapsed: true,
                    layerContainerSelector: '.leaflet-layerstree-node:not(.leaflet-layerstree-header)'
                }).addTo(map);
                console.log("✅ [cargarCapas] Control L.control.layers.tree añadido.");
            } catch (controlError) {
                console.error("❌ [cargarCapas] ERROR al crear control:", controlError); return;
            }

            // --- 4. Código Post-Render ---
            controlContainer = controlCapas.getContainer();
            if (!controlContainer) { console.error("❌ [cargarCapas] No se pudo obtener contenedor."); return; }

            // 4a. Asignar data-layer-id a checkboxes hijos
            const layerCheckboxes = controlContainer.querySelectorAll('.leaflet-layerstree-node:not(.leaflet-layerstree-header) input[type="checkbox"]');
            layerCheckboxes.forEach(checkbox => {
                let labelElement = checkbox.closest('label') || checkbox.closest('.leaflet-layerstree-node')?.querySelector('.leaflet-layerstree-node-label');
                if (labelElement) {
                    const labelText = labelElement.textContent?.trim();
                    if (labelText) {
                        for (const id in layerMetadataStore) {
                            if (layerMetadataStore[id].nombre === labelText) {
                                checkbox.dataset.layerId = id;
                                break;
                            }
                        }
                    }
                }
            });

            // 4b. Configurar Listener 'change' (Direct Call)
            controlContainer.addEventListener('change', (event) => {
                const checkbox = event.target;
                if (checkbox.type !== 'checkbox') return;
                const layerId = checkbox.dataset.layerId;

                if (layerId) {
                    const metadata = layerMetadataStore[layerId];
                    console.log(`[Listener] Metadata RECUPERADA para ${layerId}:`, metadata);

                    if (!metadata) { console.warn(`[Listener] No metadata for ${layerId}`); return; }

                    console.log(`[Listener] Change en CAPA ${layerId} (${metadata.nombre}), checked: ${checkbox.checked}`);
                    if (checkbox.checked) {
                        if (!activeVectorLayers[layerId] || !map.hasLayer(activeVectorLayers[layerId])) {
                            handleLoadAndAddLayer(metadata, layerId, checkbox); 
                        }
                    } else {
                        handleRemoveLayer(metadata, layerId);
                    }
                    updateParentCheckboxState(metadata.parentId);
                } else {
                    const nodeElement = checkbox.closest('.leaflet-layerstree-node');
                    if (nodeElement && checkbox.classList.contains('leaflet-layerstree-sel-all-checkbox')) {
                        const childrenContainer = nodeElement.querySelector('.leaflet-layerstree-children');
                        if (childrenContainer) {
                            const categoryLabel = nodeElement.querySelector('.leaflet-layerstree-header-label')?.textContent || '?';
                            const isChecked = checkbox.checked;
                            const childCheckboxes = childrenContainer.querySelectorAll('input[type="checkbox"][data-layer-id]');
                            childCheckboxes.forEach(childCheckbox => {
                                const childLayerId = childCheckbox.dataset.layerId;
                                const childMetadata = layerMetadataStore[childLayerId];
                                if (childMetadata) {
                                    childCheckbox.checked = isChecked;
                                    if (isChecked) {
                                        if (!activeVectorLayers[childLayerId] || !map.hasLayer(activeVectorLayers[childLayerId])) {
                                            handleLoadAndAddLayer(childMetadata, childLayerId, childCheckbox);
                                        }
                                    } else {
                                        handleRemoveLayer(childMetadata, childLayerId);
                                    }
                                }
                            });
                        } else { console.warn("[Listener] No se encontró '.leaflet-layerstree-children' dentro del nodo."); }
                    } else {
                        console.log("[Listener] Checkbox sin layerId no identificado como categoría 'select all'.");
                    }
                }
            });

            console.log("✅ [cargarCapas] Listener 'change' (v5) configurado.");

            // Adjuntar refs al mapa para SessionManager
            if (map) {
                map.sessionLayerMetadata = layerMetadataStore;
                map.sessionControlContainer = controlContainer;
                map.sessionActiveVectorLayers = activeVectorLayers;
                console.log("[cargarCapas] Referencias para sesión adjuntadas.");
            }
        })
        .catch(error => {
            console.error("❌ [cargarCapas] Error general:", error);
            alert("Error al cargar la configuración de capas.");
        });

    // --- Función Auxiliar para Cargar y Añadir Capa ---
    function handleLoadAndAddLayer(metadata, layerId, checkboxElement) {
        console.log(` ==> [handleLoad] INICIO para ${layerId} ('${metadata.nombre}', formato: ${metadata.formato})`);

        const loadingIndicator = document.getElementById('loading-indicator-unidades');
        const loadingIndicatorText = loadingIndicator ? loadingIndicator.querySelector('.loading-text') : null;

        if (activeVectorLayers[layerId] === 'loading') { console.log(` ==> [handleLoad] Carga en progreso ${layerId}.`); return; }
        activeVectorLayers[layerId] = 'loading';

        if (loadingIndicator) {
            if (loadingIndicatorText) loadingIndicatorText.textContent = `Cargando ${metadata.nombre}...`;
            loadingIndicator.classList.remove('hidden');
        }

        let getGeoJsonPromise;

        if (metadata.formato === 'shapefile_zip') {
            console.log(` ==> [handleLoad] Formato Shapefile. Fetching ArrayBuffer...`);
            getGeoJsonPromise = fetch(metadata.url)
                .then(res => res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`)))
                .then(buffer => {
                    if (typeof shp === 'undefined') throw new Error("shpjs no cargado");
                    return shp(buffer);
                })
                .then(geojson => {
                    if (!geojson?.type) throw new Error("shpjs no devolvió GeoJSON válido");
                    return geojson;
                });
        } else if (metadata.formato === 'geojson' || !metadata.formato) {
            console.log(` ==> [handleLoad] Formato GeoJSON/Default. Fetching JSON...`);
            getGeoJsonPromise = fetch(metadata.url)
                .then(res => res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`)));
        } else {
            getGeoJsonPromise = Promise.reject(new Error(`Formato no soportado: ${metadata.formato}`));
        }

        getGeoJsonPromise
            .then(geojson => {
                console.log(` ==> [handleLoad] Creando capa Leaflet ${layerId}...`);
                let capaLeaflet = null;
                try { capaLeaflet = crearCapaVectorial(geojson, metadata, map, tilesActivos, activeVectorLayers, maxTiles); }
                catch (e) { console.error(`❌ Error crearCapa ${layerId}:`, e); throw e; }
                if (capaLeaflet?.addTo) {
                    capaLeaflet._isCatalogLayer = true; 
                    capaLeaflet._layerId = layerId; 
                    capaLeaflet._originalStyle = capaLeaflet.options.style;
                    capaLeaflet.addTo(map); 
                    activeVectorLayers[layerId] = capaLeaflet;
                    console.log(` ===> [handleLoad] Capa ${layerId} (${metadata.formato||'geojson'}) AÑADIDA.`);
                    if (metadata.esIndice && metadata.nombre.startsWith("Indice MP H")) updateDesactivarButtonVisibility();
                } else { console.error(`❌ ${layerId} no se creó bien.`); throw new Error("Creación fallida."); }
            })
            .catch(error => {
                console.error(`❌ ==> [handleLoad] Error final ${layerId} (${metadata.nombre}):`, error);
                if (checkboxElement) checkboxElement.checked = false;
                if (activeVectorLayers[layerId] === 'loading') delete activeVectorLayers[layerId];
                updateParentCheckboxState(metadata.parentId);
                if (error.message.includes('shpjs')) alert(`Error procesando Shapefile '${metadata.nombre}'. Verifique contenido del ZIP.`);
                else if (error.message.includes('HTTP')) alert(`Error descargando capa '${metadata.nombre}'. Verifique ruta/conexión.`);
                else if (error instanceof SyntaxError) alert(`Error procesando capa '${metadata.nombre}'. El archivo no parece ser JSON válido.`);
                else alert(`Error cargando capa '${metadata.nombre}'.`);
            })
            .finally(() => {
                if (loadingIndicator) loadingIndicator.classList.add('hidden');
                if (activeVectorLayers[layerId] === 'loading') { delete activeVectorLayers[layerId]; if (checkboxElement?.checked) { checkboxElement.checked = false; updateParentCheckboxState(metadata.parentId); } }
            });
    } // --- Fin handleLoadAndAddLayer ---

    // --- Función Auxiliar para Quitar Capa Vectorial ---
    function handleRemoveLayer(metadata, layerId) {
        const currentLayer = activeVectorLayers[layerId];
        if (currentLayer instanceof L.Layer) {
            if (map.hasLayer(currentLayer)) map.removeLayer(currentLayer);
            delete activeVectorLayers[layerId];
            console.log(` ===> [handleRemove] Capa ${layerId} REMOVIDA.`);
            if (metadata.esIndice && metadata.nombre.startsWith("Indice MP H")) updateDesactivarButtonVisibility();
        } else if (currentLayer === 'loading') {
            console.warn(` ==> [handleRemove] ${layerId} estaba cargando. Limpiando ref.`);
            delete activeVectorLayers[layerId];
        }
        const checkbox = controlContainer?.querySelector(`input[data-layer-id="${layerId}"]`);
        if (checkbox?.checked) checkbox.checked = false;
    }

    // --- Función Auxiliar para Crear Capa Vectorial (L.geoJSON) ---
    function crearCapaVectorial(geojson, metadata, map, tilesActivosRef, activeVectorLayersRef, maxTiles) {
        let estiloCapa = {};
        let estiloEsFuncion = false;
        let esCapaDePuntos = false;

        if (geojson?.features?.[0]?.geometry?.type.includes('Point')) { esCapaDePuntos = true; }
        console.log(`[crearCapa] ${metadata.nombre}: Detectada como capa de puntos? ${esCapaDePuntos}`);

        let opcionesCapa = {
            onEachFeature: function(feature, layer) {
                // --- POPUPS para capas conocidas ---
                if (metadata.nombre === "Geology") { 
                    const props = feature.properties || {};
                    layer.bindPopup(`<strong>Unit name:</strong> ${props.Unit_abbre || ''}<br>
                        <strong>Litology:</strong> ${props.Lithology || ''}<br>
                        <strong>Age:</strong> ${props.Age || ''}`);
                } else if (metadata.nombre.startsWith("Oil_Wells")) { 
                    const props = feature.properties || {};
                    layer.bindPopup(`<strong>Well:</strong> ${props.WELL_ID || ''}`);
                } else if (metadata.nombre === "Faults") { 
                    const props = feature.properties || {};
                    layer.bindPopup(`<strong>Fault:</strong> ${props.Nom_Estruc || ''}`);
                }
                // --- LÓGICA PARA INDICES TOPO ---
                else if (metadata.nombre.startsWith("Topographic Maps") || metadata.nombre.startsWith("TopMaps") || metadata.nombre.includes("Topographic")) {
                    // Normalizar extracción de nombre de tile
                    let nombreTile = (feature.properties && (feature.properties.name || feature.properties.NAME || feature.properties.Name)) ||
                                     (feature.properties && feature.properties.file_path && feature.properties.file_path.split('/').pop().replace('.tif',''));
                    if (!nombreTile) return;
                    // quitar sufijos comunes como _trasladada
                    nombreTile = String(nombreTile).replace(/_trasladada$/i, '');

                    layer.setStyle(COLORES_ESTILO.INDICE_TOPO);
                    layer.bindTooltip(`📌 Map: ${nombreTile}`);

                    layer.on("mouseover", (e) => { e.target.setStyle(COLORES_ESTILO.INDICE_HOVER); e.target.bringToFront(); });
                    layer.on("mouseout", (e) => {
                        const id = `tile_${nombreTile}`;
                        if (tilesActivosRef[id]) e.target.setStyle(COLORES_ESTILO.INDICE_ACTIVO);
                        else if (layer.options.style === COLORES_ESTILO.INDICE_INACTIVO_VISTO) {}
                        else e.target.setStyle(COLORES_ESTILO.INDICE_TOPO);
                    });

                    layer.on("click", (e) => {
                        L.DomEvent.stopPropagation(e);
                        const id = `tile_${nombreTile}`;

                        // Si ya está activo => desactivar
                        if (tilesActivosRef[id]) {
                            if (map.hasLayer(tilesActivosRef[id])) map.removeLayer(tilesActivosRef[id]);
                            delete tilesActivosRef[id];
                            // resetear estilo
                            layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO);
                            updateDesactivarButtonVisibility();
                            return;
                        }

                        // comprobar límite
                        if (Object.keys(tilesActivosRef).length >= maxTiles) { alert(`⚠️ Máx ${maxTiles}`); return; }

                        // Construir URL usando base configurable
                        // Estructura final: /tiles/<nombreTile>/{z}/{x}/{y}.png
                        const tileUrl = `${TILES_BASE_URL}${encodeURIComponent(nombreTile)}/{z}/{x}/{y}.png`;
                        console.log(`[crearCapa] Cargando tile desde: ${tileUrl}`);

                        // crear tileLayer con control de errores:
                        const tl = L.tileLayer(tileUrl, {
                            attribution: `Topo ${nombreTile}`,
                            maxZoom: 14,
                            minZoom: 1,
                            tms: true,
                            pane: 'tilePane'
                        });

                        // inicializar contador de errores si no existe
                        tilesErrorCount[id] = 0;
                        const MAX_TILE_ERRORS = 8; // umbral: si se producen muchos errores, quitar capa

                        tl.on('tileerror', (err) => {
                            console.warn(`[tileerror] ${id}`, err);
                            tilesErrorCount[id] = (tilesErrorCount[id] || 0) + 1;
                            // si demasiados errores, quitar la capa y avisar
                            if (tilesErrorCount[id] >= MAX_TILE_ERRORS) {
                                console.error(`[tileerror] Muchos errores para ${id}. Eliminando capa.`);
                                if (map.hasLayer(tl)) map.removeLayer(tl);
                                delete tilesActivosRef[id];
                                tilesErrorCount[id] = 0;
                                layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO);
                                updateDesactivarButtonVisibility();
                                alert(`No se pudieron cargar los tiles para ${nombreTile} (demasiados errores).`);
                            }
                        });

                        // añadir al mapa y registrar
                        tl.addTo(map);
                        tilesActivosRef[id] = tl;
                        layer.setStyle(COLORES_ESTILO.INDICE_ACTIVO);
                        updateDesactivarButtonVisibility();
                    });
                } // --- FIN Indice Topo

                // --- LÓGICA PARA INDICES CREOLE (similar pero distintas rutas) ---
                else if (metadata.esIndice && metadata.nombre.startsWith("Exploration Maps")) {
                    let nombreTile = feature.properties?.name || feature.properties?.Name || feature.properties?.HOJA || feature.properties?.NAME || feature.properties?.mapa;
                    if (!nombreTile) {
                        console.warn(`[crearCapa] No se encontró ID de tile en índice Creole '${metadata.nombre}'`);
                        return;
                    }
                    nombreTile = String(nombreTile).replace(/_trasladada$/i, '');

                    layer.setStyle(COLORES_ESTILO.INDICE_CREOLE);
                    layer.bindTooltip(`🗺️ Map: ${nombreTile}`);

                    layer.on("mouseover", (e) => { e.target.setStyle(COLORES_ESTILO.INDICE_HOVER); e.target.bringToFront(); });
                    layer.on("mouseout", (e) => {
                        const id = `tile_${nombreTile}`;
                        if (tilesActivosRef[id]) { e.target.setStyle(COLORES_ESTILO.INDICE_ACTIVO); }
                        else if (layer.options.style === COLORES_ESTILO.INDICE_INACTIVO_VISTO) {}
                        else { e.target.setStyle(COLORES_ESTILO.INDICE_CREOLE); }
                    });

                    layer.on("click", (e) => {
                        L.DomEvent.stopPropagation(e);
                        const id = `tile_${nombreTile}`;
                        if (tilesActivosRef[id]) {
                            if (map.hasLayer(tilesActivosRef[id])) map.removeLayer(tilesActivosRef[id]);
                            delete tilesActivosRef[id];
                            layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO);
                            updateDesactivarButtonVisibility();
                            return;
                        }
                        if (Object.keys(tilesActivosRef).length >= maxTiles) { alert(`⚠️ Máx ${maxTiles}`); return; }

                        // construir ruta específica para Creole (ejemplo mantiene patrón /data/<categoria>/tiles/Creole_50k/<nombreTile>)
                        let tileUrl;
                        if (metadata.nombre.includes("50")) {
                            tileUrl = `${TILES_BASE_URL}${encodeURIComponent(metadata.categoria)}/tiles/Creole_50k/${encodeURIComponent(nombreTile)}/{z}/{x}/{y}.png`;
                        } else if (metadata.nombre.includes("100")) {
                            tileUrl = `${TILES_BASE_URL}${encodeURIComponent(metadata.categoria)}/tiles/Creole_100k/${encodeURIComponent(nombreTile)}/{z}/{x}/{y}.png`;
                        } else {
                            console.error(`[crearCapa] No se pudo determinar la escala para índice Creole: ${metadata.nombre}`);
                            return;
                        }
                        console.log(`[crearCapa] Cargando tile Creole desde: ${tileUrl}`);

                        const tl = L.tileLayer(tileUrl, {
                            attribution: `Exploration Maps ${nombreTile}`,
                            maxZoom: 14, minZoom: 1,
                            tms: true,
                            pane: 'tilePane'
                        });

                        tilesErrorCount[id] = 0;
                        const MAX_TILE_ERRORS = 8;
                        tl.on('tileerror', (err) => {
                            console.warn(`[tileerror] ${id}`, err);
                            tilesErrorCount[id] = (tilesErrorCount[id] || 0) + 1;
                            if (tilesErrorCount[id] >= MAX_TILE_ERRORS) {
                                if (map.hasLayer(tl)) map.removeLayer(tl);
                                delete tilesActivosRef[id];
                                tilesErrorCount[id] = 0;
                                layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO);
                                updateDesactivarButtonVisibility();
                                alert(`No se pudieron cargar los tiles Creole para ${nombreTile} (demasiados errores).`);
                            }
                        });

                        tl.addTo(map);
                        tilesActivosRef[id] = tl;
                        layer.setStyle(COLORES_ESTILO.INDICE_ACTIVO);
                        updateDesactivarButtonVisibility();
                    });
                }
            }
        };

        const randomColor = () => {
            const letters = "0123456789ABCDEF"; let color1 = "#";
            for (let i = 0; i < 6; i++) color1 += letters[Math.floor(Math.random() * 16)];
            return color1;
        };

        if (esCapaDePuntos) {
            opcionesCapa.pointToLayer = function(feature, latlng) {
                const fillColorAleatorio = randomColor();
                return L.circleMarker(latlng, {
                    radius: 5,
                    fill: true,
                    fillColor: fillColorAleatorio,
                    fillOpacity: 0.8,
                    stroke: true,
                    color: "#000000",
                    weight: 1,
                    opacity: 1
                });
            };
        } else {
            let estiloBaseLineasPoligonos = {};
            let estiloBaseEsFuncion = false;

            if (metadata.nombre.startsWith("Indice MP H")) { estiloBaseLineasPoligonos = COLORES_ESTILO.INDICE_TOPO; }
            else if (metadata.nombre === "Limite_estado") { estiloBaseLineasPoligonos = COLORES_ESTILO.LIMITE_ESTADO; }
            else if (metadata.nombre.startsWith("Exploration Maps")) { estiloBaseLineasPoligonos = COLORES_ESTILO.INDICE_CREOLE; }
            else if (metadata.nombre === "Faults") { estiloBaseLineasPoligonos = COLORES_ESTILO.FAULTS; }
            else if (metadata.nombre === "Geology") { estiloBaseEsFuncion = true; }
            else { estiloBaseLineasPoligonos = COLORES_ESTILO.DEFAULT; }

            opcionesCapa.style = estiloBaseEsFuncion ? function(feature) {
                const unit = feature.properties?.Unit_abbre;
                const fillColor = (typeof coloresUnidades !== 'undefined' && coloresUnidades[unit]) ? coloresUnidades[unit] : "#FF00FE";
                return { 
                    fillColor: fillColor, 
                    color: "black",
                    weight: 1,
                    fillOpacity: 0.7
                };
            } : estiloBaseLineasPoligonos;
        }

        console.log(`[crearCapa] Opciones FINALES para L.geoJSON (${metadata.nombre}):`, opcionesCapa);
        let capaLeaflet = L.geoJSON(geojson, opcionesCapa);
        return capaLeaflet;
    } // --- Fin crearCapaVectorial ---

    // --- Función Auxiliar para Actualizar Checkbox Padre ---
    function updateParentCheckboxState(parentId) {
        if (!controlContainer || !parentId) return;
        const categoryHeaderNodes = controlContainer.querySelectorAll('.leaflet-layerstree-header.leaflet-layerstree-node');
        let parentCheckbox = null;
        categoryHeaderNodes.forEach(headerNode => {
            const labelElement = headerNode.querySelector('.leaflet-layerstree-header-label');
            if (labelElement) {
                const categoryLabelText = labelElement.textContent?.trim();
                let foundMatch = false;
                for (const id in layerMetadataStore) {
                    if (layerMetadataStore[id].parentId === parentId && layerMetadataStore[id].categoria === categoryLabelText) {
                        foundMatch = true; break;
                    }
                }
                if (foundMatch) parentCheckbox = headerNode.querySelector('input[type="checkbox"]');
            }
        });

        if (!parentCheckbox) return;
        let allChildrenChecked = true, noneChildrenChecked = true, childrenFound = false;
        for (const id in layerMetadataStore) {
            if (layerMetadataStore[id].parentId === parentId) {
                childrenFound = true;
                const childCheckbox = controlContainer.querySelector(`input[data-layer-id="${id}"]`);
                if (childCheckbox) {
                    if (childCheckbox.checked) noneChildrenChecked = false; else allChildrenChecked = false;
                } else allChildrenChecked = false;
            }
        }
        if (!childrenFound) { parentCheckbox.indeterminate = false; parentCheckbox.checked = false; }
        else if (allChildrenChecked) { parentCheckbox.indeterminate = false; parentCheckbox.checked = true; }
        else if (noneChildrenChecked) { parentCheckbox.indeterminate = false; parentCheckbox.checked = false; }
        else { parentCheckbox.indeterminate = true; parentCheckbox.checked = false; }
    } // --- Fin updateParentCheckboxState ---

    // --- Función Auxiliar para Botón Desactivar Tiles ---
    function setupDesactivarTilesButton(map, tilesActivosRef, activeVectorLayersRef, layerMetadataStoreRef) {
        const button = document.getElementById("btnDesactivarTiles");
        if (!button) { console.error("[setupBtn] Botón 'btnDesactivarTiles' no encontrado."); return; }
        button.style.display = "none";
        button.addEventListener("click", () => {
            const tileIds = Object.keys(tilesActivosRef);
            tileIds.forEach(tileLayerId => {
                if (tilesActivosRef[tileLayerId] && map.hasLayer(tilesActivosRef[tileLayerId])) map.removeLayer(tilesActivosRef[tileLayerId]);
                delete tilesActivosRef[tileLayerId];
            });
            Object.keys(activeVectorLayersRef).forEach(layerId => {
                const metadata = layerMetadataStoreRef[layerId];
                const vectorLayer = activeVectorLayersRef[layerId];
                if (metadata?.esIndice && metadata.nombre.startsWith("Indice MP H") && vectorLayer && map.hasLayer(vectorLayer)) {
                    vectorLayer.eachLayer(layer => {
                        let nt = layer.feature.properties?.name || (layer.feature.properties?.file_path && layer.feature.properties.file_path.split('/').pop().replace('.tif', ''));
                        if (nt) layer.setStyle(COLORES_ESTILO.INDICE_TOPO);
                    });
                }
            });
            alert("🛑 Mapas topográficos desactivados.");
            button.style.display = "none";
        });
    } // --- Fin setupDesactivarTilesButton ---

    // --- Función Auxiliar para Visibilidad Botón Desactivar ---
    function updateDesactivarButtonVisibility() {
        const button = document.getElementById("btnDesactivarTiles");
        if(button) button.style.display = Object.keys(tilesActivos).length > 0 ? "block" : "none";
    }

    // --- Llamada Inicial para configurar el botón ---
    setupDesactivarTilesButton(map, tilesActivos, activeVectorLayers, layerMetadataStore);
} // end cargarCapas