// ================================================
// Archivo: cargarCapas.js
// v5 - Corregido scope controlContainer y selector de categoría
// ================================================

function cargarCapas(map, baseMaps) {
	
    // Clase personalizada que traslada las coordenadas de los tiles en el frontend.
    L.TranslatedTileLayer = L.TileLayer.extend({
    initialize: function (url, options) {
        // Guardamos los parámetros del centro
        this._sourceCenterTile = { x: options.sourceCenterX, y: options.sourceCenterY };
        this._targetCenterTile = { x: options.targetCenterX, y: options.targetCenterY };
        this._centerZoom = options.centerZoom;
        L.TileLayer.prototype.initialize.call(this, url, options);
    },

    getTileUrl: function (coords) {
        const z = coords.z;

        // Calculamos el factor de escala entre el zoom actual y el zoom de referencia
        const zoomFactor = Math.pow(2, z - this._centerZoom);
        
        // Calculamos el delta en el zoom de referencia (centerZoom)
        const dx_ref = this._targetCenterTile.x - this._sourceCenterTile.x;
        const dy_ref = this._targetCenterTile.y - this._sourceCenterTile.y;

        // Escalamos el delta al zoom actual
        const dx_current = dx_ref * zoomFactor;
        const dy_current = dy_ref * zoomFactor;
        
        // Aplicamos el delta INVERSO a las coordenadas que Leaflet quiere
        const source_x = Math.round(coords.x - dx_current);
        const source_y = Math.round(coords.y - dy_current);

        const sourceCoords = { z: z, x: source_x, y: source_y };

        return L.Util.template(this._url, sourceCoords);
    }
});

    // Helper para instanciar la nueva clase
    L.translatedTileLayer = function (url, options) {
        return new L.TranslatedTileLayer(url, options);
    };

    // =======================================================================
    // FIN: LÓGICA PARA EL MODO DEMO
    // =======================================================================
    // --- Variables de estado ---
    let controlCapas = null;
    let activeVectorLayers = {};
    let layerMetadataStore = {};
    let tilesActivos = {};
    let controlContainer = null; // Declarado en scope superior
    const maxTiles = 10;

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
            // console.log("[cargarCapas] baseTree construido:", baseTree);

            // --- 2. Construcción de overlaysTree ---
            layerMetadataStore = {};
            let overlaysTree = { label: "Layers", selectAllCheckbox: false, children: [] };
             // ... (Lógica para poblar overlaysTree y layerMetadataStore - SIN CAMBIOS DESDE v4) ...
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
                                        formato: capaMeta.formato || 'geojson', // <<< LEER 'formato' del JSON, default a geojson
                                        categoria: categoria,
                                        esIndice: capaMeta.tipo === "indice",
                                        areaIndice: capaMeta.tipo === "indice" ? (capaMeta.nombre.includes("H19") ? "H19" : capaMeta.nombre.includes("H20") ? "H20" : "H18") : null,
                                        estiloEspecial: (capaMeta.nombre === "Faults" || capaMeta.nombre === "Geology") ? capaMeta.nombre : null,
                                        parentId: categoryId
                                    };
                                    // <<< LOG: Qué se va a guardar >>>
                                    console.log(`[cargarCapas] Guardando metadata para ${layerId} ('${metadataToStore.nombre}'):`, metadataToStore); 
                                    
                                    // Guardar en el store
                                    layerMetadataStore[layerId] = metadataToStore; 
                                    
                                    // Añadir a overlaysTree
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
            
            // <<< LOG: Contenido final del store >>>
            console.log("[cargarCapas] Contenido FINAL de layerMetadataStore:", JSON.stringify(layerMetadataStore, null, 2));

            // --- 3. Crear el Control de Capas ---
            if (controlCapas) { try { map.removeControl(controlCapas); } catch (e) { /* ignore */ } }
            try {
                controlCapas = L.control.layers.tree(baseTree, overlaysTree, {
                    collapsed: true,
                    layerContainerSelector: '.leaflet-layerstree-node:not(.leaflet-layerstree-header)' // Mantenido por si acaso
                }).addTo(map);
                console.log("✅ [cargarCapas] Control L.control.layers.tree añadido.");
            } catch (controlError) {
                console.error("❌ [cargarCapas] ERROR al crear control:", controlError); return;
            }

            // --- 4. Código Post-Render ---
            controlContainer = controlCapas.getContainer(); // Asignar a la variable del scope superior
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
                        // if (!checkbox.dataset.layerId) console.warn(`   [PostRender] No metadata for label: "${labelText}"`);
                    }
                } // else console.warn("   [PostRender] No label for checkbox?");
            });


            // 4b. Configurar Listener 'change' (Direct Call)
            controlContainer.addEventListener('change', (event) => {
                const checkbox = event.target;
                if (checkbox.type !== 'checkbox') return;
                const layerId = checkbox.dataset.layerId;

                if (layerId) { // --- CASO 1: Clic en Checkbox de CAPA INDIVIDUAL ---
                    const metadata = layerMetadataStore[layerId];
                    console.log(`[Listener] Metadata RECUPERADA para ${layerId}:`, metadata);

                    if (!metadata) { console.warn(`[Listener] No metadata for ${layerId}`); return; }

                    console.log(`[Listener] Change en CAPA ${layerId} (${metadata.nombre}), checked: ${checkbox.checked}`);
                    if (checkbox.checked) {
                        if (!activeVectorLayers[layerId] || !map.hasLayer(activeVectorLayers[layerId])) {
                             // <<< Pasar la metadata recuperada >>>
                            handleLoadAndAddLayer(metadata, layerId, checkbox); 
                        }
                    } else {
                        handleRemoveLayer(metadata, layerId);
                    }
                    // <<< LLAMADA CORREGIDA: updateParentCheckboxState ahora tiene acceso a controlContainer >>>
                    updateParentCheckboxState(metadata.parentId);
                } else { // --- CASO 2: Clic en Checkbox de CATEGORÍA ---
                    // <<< MODIFICADO: Nuevo selector y lógica de verificación >>>
                    const nodeElement = checkbox.closest('.leaflet-layerstree-node'); // Buscar el nodo padre
                    console.log("[Listener] Click SIN layerId. Checkbox:", checkbox, "Nodo encontrado:", nodeElement);

                    // Verificar si el nodo existe y si el checkbox clickeado es el de "select all"
                    if (nodeElement && checkbox.classList.contains('leaflet-layerstree-sel-all-checkbox')) {
                        console.log("[Listener] Nodo de CATEGORÍA confirmado:", nodeElement);
                        // Buscar el contenedor de hijos DENTRO de este nodo
                        const childrenContainer = nodeElement.querySelector('.leaflet-layerstree-children');
                        console.log("[Listener] Buscando contenedor de hijos:", childrenContainer);

                        if (childrenContainer) {
                            const categoryLabel = nodeElement.querySelector('.leaflet-layerstree-header-label')?.textContent || '?';
                            const isChecked = checkbox.checked;
                            console.log(`[Listener] Change en CATEGORÍA ${categoryLabel}, checked: ${isChecked}`);
                            const childCheckboxes = childrenContainer.querySelectorAll('input[type="checkbox"][data-layer-id]');
                            console.log(`   -> Procesando ${childCheckboxes.length} hijos...`);
                            childCheckboxes.forEach(childCheckbox => { // Iterar y llamar a handlers
                                const childLayerId = childCheckbox.dataset.layerId;
                                const childMetadata = layerMetadataStore[childLayerId];
                                console.log(`[Listener Cat] Procesando hijo ${childLayerId}. Metadata encontrada:`, !!childMetadata);
                                if (childMetadata) {
                                    childCheckbox.checked = isChecked;
                                    if (isChecked) {
                                        if (!activeVectorLayers[childLayerId] || !map.hasLayer(activeVectorLayers[childLayerId])) {
                                             // <<< Pasar la metadata recuperada >>>
                                            handleLoadAndAddLayer(childMetadata, childLayerId, childCheckbox);
                                        }
                                    } else {
                                        handleRemoveLayer(childMetadata, childLayerId);
                                    }
                                }
                            });
                             console.log(`   -> Fin procesamiento hijos categoría ${categoryLabel}`);
                        } else { console.warn("[Listener] No se encontró '.leaflet-layerstree-children' dentro del nodo."); }
                    } else {
                        console.log("[Listener] Checkbox sin layerId no identificado como categoría 'select all'.");
                    }
                }
            }); // Fin addEventListener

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

        const loadingIndicator = document.getElementById('loading-indicator-unidades'); // Reutilizamos el mismo elemento
        const loadingIndicatorText = loadingIndicator ? loadingIndicator.querySelector('.loading-text') : null; // Obtener el span del texto

        console.log(` ==> [handleLoad] INICIO para ${layerId} ('${metadata.nombre}', formato: ${metadata.formato})`);
        // Log para verificar si se encontró el indicador y el texto
        console.log(` ==> [handleLoad] Indicador encontrado?: ${!!loadingIndicator}, Texto encontrado?: ${!!loadingIndicatorText}`);
        
        if (activeVectorLayers[layerId] === 'loading') { console.log(` ==> [handleLoad] Carga en progreso ${layerId}.`); return; }
        activeVectorLayers[layerId] = 'loading';

        const esUnidadesGeo = metadata.nombre === "Geology";
        //const loadingIndicator = esUnidadesGeo ? document.getElementById('loading-indicator-unidades') : null;

        // <<< MOSTRAR INDICADOR y AJUSTAR TEXTO (si se encontraron los elementos) >>>
        if (loadingIndicator) {
            if(loadingIndicatorText) {
                 loadingIndicatorText.textContent = `Cargando ${metadata.nombre}...`; // Texto dinámico
            } else {
                 console.warn("[handleLoad] No se encontró '.loading-text' dentro del indicador.");
            }
           console.log(` ===> [handleLoad] MOSTRANDO indicador para ${metadata.nombre}...`);
           loadingIndicator.classList.remove('hidden');
       } else {
            console.error("[handleLoad] Elemento #loading-indicator-unidades no encontrado. No se mostrará indicador.");
       }

        // --- Promesa para obtener el GeoJSON (depende del formato) ---
        let getGeoJsonPromise;

        if (metadata.formato === 'shapefile_zip') {
            // --- Cargar y Procesar Shapefile ZIP ---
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

        // --- Procesar el GeoJSON resultante (común para ambos formatos) ---
        getGeoJsonPromise
        .then(geojson => { // Procesar geojson resultante
            console.log(` ==> [handleLoad] Creando capa Leaflet ${layerId}...`);
            let capaLeaflet = null;
            try { capaLeaflet = crearCapaVectorial(geojson, metadata, map, tilesActivos, activeVectorLayers, maxTiles); }
            catch (e) { console.error(`❌ Error crearCapa ${layerId}:`, e); throw e; }
            if (capaLeaflet?.addTo) {
                //console.log(capaLeaflet);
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
                // --- Manejo de Errores (común para fetch, shpjs, json parse, o creación de capa) ---
                console.error(`❌ ==> [handleLoad] Error final ${layerId} (${metadata.nombre}):`, error);
                if (checkboxElement) checkboxElement.checked = false;
                // Limpiar estado 'loading' solo si realmente falló la carga/procesamiento
                if (activeVectorLayers[layerId] === 'loading') delete activeVectorLayers[layerId];
                updateParentCheckboxState(metadata.parentId); // Actualizar estado del padre
                // Mostrar error específico
                if (error.message.includes('shpjs')) alert(`Error procesando Shapefile '${metadata.nombre}'. Verifique contenido del ZIP.`);
                else if (error.message.includes('HTTP')) alert(`Error descargando capa '${metadata.nombre}'. Verifique ruta/conexión.`);
                else if (error instanceof SyntaxError) alert(`Error procesando capa '${metadata.nombre}'. El archivo no parece ser JSON válido.`); // Error de JSON.parse
                else alert(`Error cargando capa '${metadata.nombre}'.`);
            })
            .finally(() => {
                // --- Ocultar Indicador (común) ---
                // <<< OCULTAR INDICADOR (siempre que se haya encontrado) >>>
                if (loadingIndicator) {
                    // console.log(` ===> [handleLoad] OCULTANDO indicador (${metadata.nombre}) (finally)...`);
                    loadingIndicator.classList.add('hidden');
                }
                 if (activeVectorLayers[layerId] === 'loading') { delete activeVectorLayers[layerId]; if (checkboxElement?.checked) { checkboxElement.checked = false; updateParentCheckboxState(metadata.parentId); } }
              });
    } // --- Fin handleLoadAndAddLayer ---



    // --- Función Auxiliar para Quitar Capa Vectorial ---
    function handleRemoveLayer(metadata, layerId) {
         // console.log(` ==> [handleRemove] INICIO para ${layerId} (${metadata.nombre})`);
         const currentLayer = activeVectorLayers[layerId];
         if (currentLayer instanceof L.Layer) {
             // console.log(` ===> [handleRemove] Removiendo ${layerId}...`);
             if (map.hasLayer(currentLayer)) map.removeLayer(currentLayer);
             delete activeVectorLayers[layerId];
             console.log(` ===> [handleRemove] Capa ${layerId} REMOVIDA.`);
             if (metadata.esIndice && metadata.nombre.startsWith("Indice MP H")) updateDesactivarButtonVisibility();
         } else if (currentLayer === 'loading') {
             console.warn(` ==> [handleRemove] ${layerId} estaba cargando. Limpiando ref.`);
             delete activeVectorLayers[layerId];
         } // else console.log(` ==> [handleRemove] ${layerId} no encontrada.`);
         const checkbox = controlContainer?.querySelector(`input[data-layer-id="${layerId}"]`);
         if (checkbox?.checked) checkbox.checked = false;
    }


    // --- Función Auxiliar para Crear Capa Vectorial (L.geoJSON) ---
    function crearCapaVectorial(geojson, metadata, map, tilesActivosRef, activeVectorLayersRef, maxTiles) {
         // console.log(`   [crearCapa] Creando capa para ${metadata.nombre}`);
        let estiloCapa = {};
        let estiloEsFuncion = false;
        let esCapaDePuntos = false;
        
        if (geojson?.features?.[0]?.geometry?.type.includes('Point')) { // Simplificado chequeo
            esCapaDePuntos = true;
        }
        console.log(`[crearCapa] ${metadata.nombre}: Detectada como capa de puntos? ${esCapaDePuntos}`);
                
        console.log(`[crearCapa] Estilo base para ${metadata.nombre}:`, JSON.parse(JSON.stringify(estiloCapa)));
        let opcionesCapa = {
            onEachFeature: function(feature, layer) { // Lógica onEachFeature
                 
                 if (metadata.nombre === "Geology") { 
                      const props = feature.properties || {};
                      layer.bindPopup(`<strong>Unidad:</strong> ${feature.properties.Unit_abbre}<br>
                        <strong>Litología:</strong> ${feature.properties.Lithology}<br>
                        <strong>Edad:</strong> ${feature.properties.Age}`);
                 } else if (metadata.nombre.startsWith("Oil_Wells")) { 
                      const props = feature.properties || {};
                      layer.bindPopup(`<strong>Pozo:</strong> ${feature.properties.WELL_ID}`);
                 }
                 else if (metadata.nombre.startsWith("Topographic Maps")) { 
                      let nombreTile = feature.properties?.name || feature.properties?.file_path?.split('/').pop().replace('.tif', '');
                      if (!nombreTile) return;
                      layer.setStyle(COLORES_ESTILO.INDICE_TOPO);
                      layer.bindTooltip(`📌 Map: ${nombreTile}`);
                      layer.on("mouseover", (e) => { e.target.setStyle(COLORES_ESTILO.INDICE_HOVER); e.target.bringToFront(); });
                      layer.on("mouseout", (e) => {
                          const id = `tile_${nombreTile}`; if (tilesActivosRef[id]) e.target.setStyle(COLORES_ESTILO.INDICE_ACTIVO); else if (layer.options.style === COLORES_ESTILO.INDICE_INACTIVO_VISTO) {} else e.target.setStyle(COLORES_ESTILO.INDICE_TOPO);
                       });
                      layer.on("click", (e) => {
                          L.DomEvent.stopPropagation(e); 
                          const id = `tile_${nombreTile}`;
                          const centerZoom = 14; // El zoom que usaste en el script de Python
                          const n = Math.pow(2, centerZoom);
                          const lon_deg = -0.09; // Lon de Londres
                          const lat_deg = 51.505; // Lat de Londres
                          const lat_rad = lat_deg * Math.PI / 180;
                          const targetCenterX = Math.floor((lon_deg + 180) / 360 * n);
                          const targetCenterY = Math.floor((1 - Math.log(Math.tan(lat_rad) + 1 / Math.cos(lat_rad)) / Math.PI) / 2 * n);
                          
                          if (tilesActivosRef[id]) { if (map.hasLayer(tilesActivosRef[id])) map.removeLayer(tilesActivosRef[id]); delete tilesActivosRef[id]; layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO); }
                          else { if (Object.keys(tilesActivosRef).length >= maxTiles) { alert(`⚠️ Máx ${maxTiles}`); return; } let url = `/data/${metadata.categoria}/tiles/${nombreTile}/{z}/{x}/{y}.png`; 
                          tl = L.translatedTileLayer(url, { 
                            maxZoom: 14, minZoom: 1, tms: true,
                            bounds: layer.getBounds(), pane: 'tilePane',
                            // --- Parámetros para la traslación ---
                            centerZoom: centerZoom,                 // El zoom que analizaste
                            sourceCenterX: 5176,                   // La 'x' que te dio el script
                            sourceCenterY: 8564,                   // La 'y' que te dio el script (¡OJO! Usa el valor TMS si tus tiles son TMS)
                            targetCenterX: targetCenterX,           // La 'x' calculada para Londres
                            targetCenterY: targetCenterY            // La 'y' calculada para Londres
                          });
                            /* let tl = L.tileLayer(url, { attr: `Topo ${nombreTile}`, maxZ: 14, minZ: 1, tms: true, bounds: layer.getBounds(), pane: 'tilePane' }); */ tl.on('tileerror', console.error); tl.addTo(map); tilesActivosRef[id] = tl; layer.setStyle(COLORES_ESTILO.INDICE_ACTIVO); }
                          updateDesactivarButtonVisibility();
                       });
                 } // --- INICIO: AÑADIR NUEVA LÓGICA PARA ÍNDICES CREOLE ---
                 else if (metadata.esIndice && metadata.nombre.startsWith("Exploration Maps")) {
                      // 1. Obtener nombre del tile 
                      let nombreTile = feature.properties?.name || feature.properties?.Name || feature.properties?.HOJA || feature.properties?.NAME || feature.properties?.mapa;
                      if (!nombreTile) {
                           console.warn(`[crearCapa] No se encontró ID de tile en índice Creole '${metadata.nombre}'`);
                           return;
                      }

                      // 2. Aplicar estilo inicial y tooltip
                      layer.setStyle(COLORES_ESTILO.INDICE_CREOLE); // Usar el estilo Creole
                      layer.bindTooltip(`🗺️ Map: ${nombreTile}`);

                      // 3. Lógica de Hover (idéntica a MP H, solo cambia el estilo de restauración)
                      layer.on("mouseover", (e) => { e.target.setStyle(COLORES_ESTILO.INDICE_HOVER); e.target.bringToFront(); });
                      layer.on("mouseout", (e) => {
                          const id = `tile_${nombreTile}`;
                          if (tilesActivosRef[id]) { e.target.setStyle(COLORES_ESTILO.INDICE_ACTIVO); }
                          else if (layer.options.style === COLORES_ESTILO.INDICE_INACTIVO_VISTO) {}
                          else { e.target.setStyle(COLORES_ESTILO.INDICE_CREOLE); } // Restaurar a estilo Creole
                       });

                      // 4. Lógica de Clic (idéntica a MP H, solo cambia la construcción de la URL)
                      layer.on("click", (e) => {
                          L.DomEvent.stopPropagation(e);
                          const id = `tile_${nombreTile}`;
                          if (tilesActivosRef[id]) { // Desactivar
                              if (map.hasLayer(tilesActivosRef[id])) map.removeLayer(tilesActivosRef[id]);
                              delete tilesActivosRef[id];
                              layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO);
                          } else { // Activar
                              if (Object.keys(tilesActivosRef).length >= maxTiles) { alert(`⚠️ Máx ${maxTiles}`); return; }
                              
                              // --- CONSTRUCCIÓN DE URL PARA CREOLE ---
                              let tileUrl;
                              if (metadata.nombre.includes("50")) {
                                  //tileUrl = `/geologia_tiles/Creole_50k/${nombreTile}/{z}/{x}/{y}.png`;
                                  tileUrl = `/data/${metadata.categoria}/tiles/Creole_50k/${nombreTile}/{z}/{x}/{y}.png`;
                              } else if (metadata.nombre.includes("100")) {
                                  //tileUrl = `/geologia_tiles/Creole_100k/${nombreTile}/{z}/{x}/{y}.png`;
                                  tileUrl = `/data/${metadata.categoria}/tiles/Creole_100k/${nombreTile}/{z}/{x}/{y}.png`;
                              } else {
                                  //console.error(`[crearCapa] No se pudo determinar la escala para el índice Creole: ${metadata.nombre}`);
                                  //return; // No cargar si no se sabe la escala
                                  console.error(`[crearCapa] No se pudo determinar escala para índice Creole: ${metadata.nombre}`);
                                  return;
                              }
                              console.log(`[crearCapa] Cargando tile Creole desde: ${tileUrl}`);
                              // --- FIN CONSTRUCCIÓN URL ---

                              let tl = L.tileLayer(tileUrl, {
                                   attribution: `Exploration Maps ${nombreTile}`,
                                   maxZoom: 14, minZoom: 1, // Ajusta si es necesario
                                   tms: true, // ¡VERIFICA!
                                   bounds: layer.getBounds(), pane: 'tilePane'
                               });
                              tl.on('tileerror', console.error);
                              tl.addTo(map);
                              tilesActivosRef[id] = tl;
                              layer.setStyle(COLORES_ESTILO.INDICE_ACTIVO);
                          }
                          updateDesactivarButtonVisibility();
                       });
                 }
                 // --- FIN: AÑADIR NUEVA LÓGICA PARA ÍNDICES CREOLE ---
            }
        };
        const randomColor = () => {
            const letters = "0123456789ABCDEF"; let color1 = "#";
            for (let i = 0; i < 6; i++) color1 += letters[Math.floor(Math.random() * 16)];
            return color1;
        };// --- Añadir opciones específicas según el tipo ---
        if (esCapaDePuntos) {
             console.log(`[crearCapa] ${metadata.nombre}: Aplicando SOLO pointToLayer.`);
            // Para capas de puntos, SOLO definir pointToLayer
            opcionesCapa.pointToLayer = function(feature, latlng) {
                const fillColorAleatorio = randomColor();
                // console.log("Generando color para punto:", fillColorAleatorio);
                return L.circleMarker(latlng, {
                    // Definir TODO explícitamente para asegurar
                    radius: 5,
                    fill: true,
                    fillColor: fillColorAleatorio,
                    fillOpacity: 0.8, // Opacidad decente
                    stroke: true,
                    color: "#000000", // Borde negro
                    weight: 1,
                    opacity: 1
                });
            };
            // NO añadir la opción 'style' aquí

        } else {
            // Para líneas/polígonos (o mixto), definir 'style'
            console.log(`[crearCapa] ${metadata.nombre}: Aplicando opción 'style'.`);
            let estiloBaseLineasPoligonos = {};
            let estiloBaseEsFuncion = false;

            // Determinar estilo BASE para líneas/polígonos
            if (metadata.nombre.startsWith("Indice MP H")) { estiloBaseLineasPoligonos = COLORES_ESTILO.INDICE_TOPO; }
            else if (metadata.nombre === "Limite_estado") { estiloBaseLineasPoligonos = COLORES_ESTILO.LIMITE_ESTADO; }
            else if (metadata.nombre.startsWith("Exploration Maps")) { estiloBaseLineasPoligonos = COLORES_ESTILO.INDICE_CREOLE; }
            else if (metadata.nombre === "Faults") { estiloBaseLineasPoligonos = COLORES_ESTILO.FAULTS; }
            else if (metadata.nombre === "Geology") { estiloBaseEsFuncion = true; } // Usará función
            else { estiloBaseLineasPoligonos = COLORES_ESTILO.DEFAULT; } // Default para otras líneas/polígonos

            opcionesCapa.style = estiloBaseEsFuncion ? function(feature) {
                const unit = feature.properties?.Unit_abbre;
                    // Asume 'coloresUnidades' global
                    const fillColor = (typeof coloresUnidades !== 'undefined' && coloresUnidades[unit]) ? coloresUnidades[unit] : "#FF00FE"; // Rosa si no encuentra
                    
                    // <<< ASEGURARSE DE DEVOLVER EL OBJETO COMPLETO >>>
                    return { 
                        fillColor: fillColor, 
                        color: "black",      // Color del borde
                        weight: 1,           // Grosor del borde
                        fillOpacity: 0.7     // Opacidad del relleno
                    };
                }:
                // --- Objeto de estilo para otras líneas/polígonos ---
                estiloBaseLineasPoligonos; 
                
            // Podríamos añadir pointToLayer aquí también con un estilo por defecto si la capa es mixta,
            // pero si asumimos que son o puntos o líneas/polígonos, esto es más simple.
             console.log(`[crearCapa] Estilo base para ${metadata.nombre} (líneas/polígonos):`, opcionesCapa.style);
        }

        console.log(`[crearCapa] Opciones FINALES para L.geoJSON (${metadata.nombre}):`, opcionesCapa);
        let capaLeaflet = L.geoJSON(geojson, opcionesCapa);
        return capaLeaflet;
    } // --- Fin crearCapaVectorial ---


    // --- Función Auxiliar para Actualizar Checkbox Padre ---
    // (Usa 'controlContainer' del scope superior - Corregido)
    function updateParentCheckboxState(parentId) {
        if (!controlContainer || !parentId) return; // Ahora controlContainer está disponible
        const categoryHeaderNodes = controlContainer.querySelectorAll('.leaflet-layerstree-header.leaflet-layerstree-node');
        let parentCheckbox = null;
        // ... (Lógica para encontrar parentCheckbox - SIN CAMBIOS DESDE v4) ...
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
        // ... (Lógica para verificar hijos y actualizar estado padre - SIN CAMBIOS DESDE v4) ...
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


    // --- Función Auxiliar para Botón Desactivar Tiles (sin cambios) ---
    function setupDesactivarTilesButton(map, tilesActivosRef, activeVectorLayersRef, layerMetadataStoreRef) {
         // ... (Tu código actual SIN CAMBIOS DESDE v4) ...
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
                           let nt = layer.feature.properties?.name || layer.feature.properties?.file_path?.split('/').pop().replace('.tif', '');
                           if (nt) layer.setStyle(COLORES_ESTILO.INDICE_TOPO);
                      });
                 }
            });
            alert("🛑 Mapas topográficos desactivados.");
            button.style.display = "none";
        });
    } // --- Fin setupDesactivarTilesButton ---


    // --- Función Auxiliar para Visibilidad Botón Desactivar (sin cambios) ---
    function updateDesactivarButtonVisibility() {
         const button = document.getElementById("btnDesactivarTiles");
         if(button) button.style.display = Object.keys(tilesActivos).length > 0 ? "block" : "none";
    }


    // --- Llamada Inicial para configurar el botón ---
    setupDesactivarTilesButton(map, tilesActivos, activeVectorLayers, layerMetadataStore);

} 