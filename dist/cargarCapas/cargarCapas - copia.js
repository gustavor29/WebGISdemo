// ================================================
// Archivo: cargarCapas.js
// v5 - Corregido scope controlContainer y selector de categoría
// ================================================

function cargarCapas(map, baseMaps) {
    // --- Variables de estado ---
    let controlCapas = null;
    let activeVectorLayers = {};
    let layerMetadataStore = {};
    let tilesActivos = {};
    let controlContainer = null; // Declarado en scope superior
    const maxTiles = 10;

    console.log("[cargarCapas] Iniciando carga...");

    // --- Constantes de Estilo ---
    const COLORES_ESTILO = { /* ... Tu objeto COLORES_ESTILO ... */
        INDICE_TOPO: { fillColor: '#808080', fillOpacity: 0.1, color: '#696969', weight: 2, opacity: 1 },
        LIMITE_ESTADO: { fillColor: '#FFA500', fillOpacity: 0.1, color: '#FF8C00', weight: 2, opacity: 1 },
        INDICE_CREOLE: { fillColor: '#800080', fillOpacity: 0.1, color: '#6A0DAD', weight: 2, opacity: 1 },
        FALLAS: { color: "red", weight: 2, fillOpacity: 0, opacity: 1 },
        DEFAULT: { fillColor: '#E0E0E0', fillOpacity: 0.1, color: '#555555', weight: 1, opacity: 1 },
        INDICE_HOVER: { weight: 4, color: '#FFFF00', fillOpacity: 0.2 },
        INDICE_ACTIVO: { weight: 3, color: 'green', fillOpacity: 0.2 },
        INDICE_INACTIVO_VISTO: { weight: 2, color: '#FF8C00', fillOpacity: 0.15 }
    };
    // Asume 'coloresUnidades' global

    // --- Petición Fetch ---
    fetch("/api/capas")
        .then(response => {
            if (!response.ok) throw new Error(`[cargarCapas] API Error: ${response.status} ${response.statusText}`);
            return response.json();
        })
        .then(data => {
            // console.log("[cargarCapas] RECIBIDO DE /api/capas:", data);

            // --- 1. Construcción de baseTree ---
            const baseTree = { label: "Mapas Base", children: [] };
            if (baseMaps && typeof baseMaps === 'object' && Object.keys(baseMaps).length > 0) {
                baseTree.children = Object.keys(baseMaps).map(nombre => ({ label: nombre, layer: baseMaps[nombre], radioGroup: "MapasBase" }));
            } else { console.warn("[cargarCapas] baseMaps vacío."); }
            // console.log("[cargarCapas] baseTree construido:", baseTree);

            // --- 2. Construcción de overlaysTree ---
            layerMetadataStore = {};
            let overlaysTree = { label: "Capas", selectAllCheckbox: false, children: [] };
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
                                    layerMetadataStore[layerId] = {
                                        nombre: capaMeta.nombre, url: capaMeta.ruta, tipo: 'vector', categoria: categoria,
                                        esIndice: capaMeta.tipo === "indice",
                                        areaIndice: capaMeta.tipo === "indice" ? (capaMeta.nombre.includes("H19") ? "H19" : capaMeta.nombre.includes("H20") ? "H20" : "H18") : null,
                                        estiloEspecial: (capaMeta.nombre === "Fallas" || capaMeta.nombre === "Unidades_geologicas") ? capaMeta.nombre : null,
                                        parentId: categoryId
                                    };
                                    categoriaNode.children.push({ label: capaMeta.nombre, layer: L.featureGroup(), layerId: layerId });
                                } else { console.warn(`[cargarCapas] Vector inválido en ${categoria}:`, capaMeta); }
                            });
                        }
                        if (categoriaNode.children.length > 0) { overlaysTree.children.push(categoriaNode); }
                        else { console.log(`[cargarCapas] Omitiendo categoría sin vectores válidos: ${categoria}`); }
                    } else { console.warn(`[cargarCapas] Categoría inválida o sin array 'vector': ${categoria}`); }
                });
            } else { console.warn("[cargarCapas] Datos API vacíos/inválidos."); }
            // console.log("[cargarCapas] ESTRUCTURA overlaysTree FINAL:", overlaysTree);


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
             // ... (Tu lógica SIN CAMBIOS DESDE v4) ...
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
                    if (!metadata) return;
                    // console.log(`[Listener] Change en CAPA ${layerId} (${metadata.nombre}), checked: ${checkbox.checked}`);
                    if (checkbox.checked) {
                        if (!activeVectorLayers[layerId] || !map.hasLayer(activeVectorLayers[layerId])) {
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
                                if (childMetadata) {
                                    childCheckbox.checked = isChecked; // Actualizar visual
                                    if (isChecked) {
                                        if (!activeVectorLayers[childLayerId] || !map.hasLayer(activeVectorLayers[childLayerId])) {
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

        })
        .catch(error => {
            console.error("❌ [cargarCapas] Error general:", error);
            alert("Error al cargar la configuración de capas.");
        });


    // --- Función Auxiliar para Cargar y Añadir Capa ---
    function handleLoadAndAddLayer(metadata, layerId, checkboxElement) {
         // console.log(` ==> [handleLoad] INICIO para ${layerId} (${metadata.nombre})`);
         const esUnidadesGeo = metadata.nombre === "Unidades_geologicas"; // Verificar nombre exacto
         //console.log(` ==> [handleLoad] INICIO para ${layerId} ('${metadata.nombre}'). Es UnidadesGeo? ${esUnidadesGeo}`);
         let loadingIndicator = null; // Inicializar a null
         if (esUnidadesGeo) {
              // Intentar obtener el elemento del DOM
              loadingIndicator = document.getElementById('loading-indicator-unidades');
              console.log(` ==> [handleLoad] Elemento Indicador (#loading-indicator-unidades) encontrado?:`, loadingIndicator ? 'Sí' : 'No');
              // Añadir verificación adicional por si el elemento existe pero está oculto por otra razón
              if (loadingIndicator) console.log(` ==> [handleLoad] Indicador tiene clase 'hidden' al inicio? :`, loadingIndicator.classList.contains('hidden'));
              else console.error("Error: No se encontró el elemento HTML con id='loading-indicator-unidades'. Verifica tu index.html");
         }
         if (activeVectorLayers[layerId] === 'loading') {
            console.log(` ==> [handleLoad] Carga ya en progreso para ${layerId}.`);
            return; // Evitar doble carga
        }
        activeVectorLayers[layerId] = 'loading';

        // Mostrar Indicador (SOLO si se encontró el elemento)
        if (loadingIndicator) {
            console.log(" ===> [handleLoad] MOSTRANDO indicador...");
            loadingIndicator.classList.remove('hidden'); // Quitar clase 'hidden'
        }
        fetch(metadata.url)
            .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
            .then(geojson => {
                 // console.log(` ==> [handleLoad] Fetch OK para ${layerId}. Creando capa...`);
                 let capaLeaflet = null;
                 try { 
                     capaLeaflet = crearCapaVectorial(geojson, metadata, map, tilesActivos, activeVectorLayers, maxTiles);
                 } catch (e) { console.error(`❌ Error crearCapa ${layerId}:`, e); throw e; }
                 /* try { // Pasar todas las refs necesarias
                     capaLeaflet = crearCapaVectorial(geojson, metadata, map, tilesActivos, activeVectorLayers, maxTiles);
                 } catch (e) { console.error(`❌ Error crearCapa ${layerId}:`, e); throw e; } */

                 if (capaLeaflet?.addTo) {
                     // console.log(` ===> [handleLoad] Añadiendo ${layerId} al mapa...`);
                     capaLeaflet._isCatalogLayer = true;
                     capaLeaflet._layerId = layerId; // Ej: "cat_1_vec_2"
                     capaLeaflet._originalStyle = capaLeaflet.options.style; // Guarda estilo original
                     capaLeaflet.addTo(map);
                     activeVectorLayers[layerId] = capaLeaflet;
                     console.log(` ===> [handleLoad] Capa ${layerId} AÑADIDA.`);
                     if (metadata.esIndice && metadata.nombre.startsWith("Indice MP H")) updateDesactivarButtonVisibility();
                 } else {
                     console.error(`❌ ==> [handleLoad] crearCapaVectorial no devolvió capa válida ${layerId}.`);
                     if (activeVectorLayers[layerId] === 'loading') delete activeVectorLayers[layerId];
                     if (checkboxElement) checkboxElement.checked = false;
                     updateParentCheckboxState(metadata.parentId);
                 }
            })
            .catch(error => {
                console.error(`❌ ==> [handleLoad] Error fetch/proc ${layerId}:`, error);
                if (checkboxElement) checkboxElement.checked = false;
                if (activeVectorLayers[layerId] === 'loading' || !(activeVectorLayers[layerId] instanceof L.Layer)) delete activeVectorLayers[layerId];
                updateParentCheckboxState(metadata.parentId);
            })
            .finally(() => {
                // Ocultar Indicador (SOLO si se encontró el elemento)
                if (loadingIndicator) {
                    console.log(" ===> [handleLoad] OCULTANDO indicador (finally)...");
                    loadingIndicator.classList.add('hidden'); // Añadir clase 'hidden'
                }
                // Limpiar estado loading residual
                if (activeVectorLayers[layerId] === 'loading') {
                     console.warn(`[handleLoad] Limpiando 'loading' residual para ${layerId}`); delete activeVectorLayers[layerId];
                     if (checkboxElement?.checked) { checkboxElement.checked = false; updateParentCheckboxState(metadata.parentId); }
                }
            });
    }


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
    // (SIN CAMBIOS FUNCIONALES, solo asegurando que respeta coloresUnidades global)
    function crearCapaVectorial(geojson, metadata, map, tilesActivosRef, activeVectorLayersRef, maxTiles) {
         // console.log(`   [crearCapa] Creando capa para ${metadata.nombre}`);
        let estiloCapa = {};
        let estiloEsFuncion = false;
        /* const layer = L.geoJSON(data, { style: style })
            .addTo(map)
            ._layerId = `cat_${catalogId}_vec_${layerIndex}`; */
        // Determinar estilo BASE...
        if (metadata.nombre.startsWith("Indice MP H")) { estiloCapa = COLORES_ESTILO.INDICE_TOPO; }
        else if (metadata.nombre === "Limite_estado") { estiloCapa = COLORES_ESTILO.LIMITE_ESTADO; }
        else if (metadata.nombre.startsWith("Indice Creole")) { estiloCapa = COLORES_ESTILO.INDICE_CREOLE; }
        else if (metadata.nombre === "Fallas") { estiloCapa = COLORES_ESTILO.FALLAS; }
        else if (metadata.nombre === "Unidades_geologicas") { estiloEsFuncion = true; } // Usa función abajo
        else { estiloCapa = COLORES_ESTILO.DEFAULT; }

        let opcionesCapa = {
            style: estiloEsFuncion ? function(feature) { // Estilo específico Unidades G.
                const unit = feature.properties?.Unit_abbre;
                const fillColor = (typeof coloresUnidades !== 'undefined' && coloresUnidades[unit]) ? coloresUnidades[unit] : "#FF00FE";
                return { fillColor: fillColor, color: "black", weight: 1, fillOpacity: 0.7 };
            } : estiloCapa,
            onEachFeature: function(feature, layer) { // Lógica onEachFeature
                 if (metadata.nombre === "Unidades_geologicas") { 
                      const props = feature.properties || {};
                      layer.bindPopup(`<strong>Unidad:</strong> ${feature.properties.Unit_abbre}<br>
                        <strong>Litología:</strong> ${feature.properties.Lithology}<br>
                        <strong>Edad:</strong> ${feature.properties.Age}`);
                 } else if (metadata.esIndice && metadata.nombre.startsWith("Indice MP H")) { /* Tu lógica Índices Topo */
                      let nombreTile = feature.properties?.name || feature.properties?.file_path?.split('/').pop().replace('.tif', '');
                      if (!nombreTile) return;
                      layer.setStyle(COLORES_ESTILO.INDICE_TOPO);
                      layer.bindTooltip(`📌 Mapa: ${nombreTile}`);
                      layer.on("mouseover", (e) => { e.target.setStyle(COLORES_ESTILO.INDICE_HOVER); e.target.bringToFront(); });
                      layer.on("mouseout", (e) => {
                          const id = `tile_${nombreTile}`; if (tilesActivosRef[id]) e.target.setStyle(COLORES_ESTILO.INDICE_ACTIVO); else if (layer.options.style === COLORES_ESTILO.INDICE_INACTIVO_VISTO) {} else e.target.setStyle(COLORES_ESTILO.INDICE_TOPO);
                       });
                      layer.on("click", (e) => {
                          L.DomEvent.stopPropagation(e); const id = `tile_${nombreTile}`;
                          if (tilesActivosRef[id]) { if (map.hasLayer(tilesActivosRef[id])) map.removeLayer(tilesActivosRef[id]); delete tilesActivosRef[id]; layer.setStyle(COLORES_ESTILO.INDICE_INACTIVO_VISTO); }
                          else { if (Object.keys(tilesActivosRef).length >= maxTiles) { alert(`⚠️ Máx ${maxTiles}`); return; } let url = `/data/${metadata.categoria}/tiles/${nombreTile}/{z}/{x}/{y}.png`; let tl = L.tileLayer(url, { attr: `Topo ${nombreTile}`, maxZ: 14, minZ: 1, tms: true, bounds: layer.getBounds(), pane: 'tilePane' }); tl.on('tileerror', console.error); tl.addTo(map); tilesActivosRef[id] = tl; layer.setStyle(COLORES_ESTILO.INDICE_ACTIVO); }
                          updateDesactivarButtonVisibility();
                       });
                 } // else { /* Popup genérico opcional */ }
            }
        };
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