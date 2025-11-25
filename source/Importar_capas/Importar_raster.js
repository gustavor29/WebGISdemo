function importarCapasRaster(map) {
    // Crear input dinámicamente
    const input = document.createElement('input');
    input.type = "file";
    input.accept = ".tif,.tiff";
    input.style.display = "none";
    document.body.appendChild(input);
    input.click();

    input.onchange = function (event) {
        const file = event.target.files[0];
        if (!file) { console.log("[ImportarRaster] No se seleccionó archivo."); input.remove(); return; }

        // <<< INICIO: Mostrar Indicador >>>
        const indicator = document.getElementById('loading-indicator-unidades'); // Reutilizar el mismo ID
        const indicatorText = indicator ? indicator.querySelector('.loading-text') : null;
        if (indicator) {
            if (indicatorText) indicatorText.textContent = `Procesando ${file.name}...`; // Texto genérico o específico
            indicator.classList.remove('hidden');
            console.log(`[ImportarRaster] MOSTRANDO indicador para ${file.name}`);
        } else { console.error("[ImportarRaster] Indicador #loading-indicator-unidades no encontrado."); }
        // <<< FIN: Mostrar Indicador >>>

        const reader = new FileReader();
        reader.onload = function (event) {
            const arrayBuffer = event.target.result;

            // Verificar si parseGeoraster y GeoRasterLayer están disponibles
            if (typeof parseGeoraster === 'undefined' || typeof GeoRasterLayer === 'undefined') {
                 alert("Error: Las librerías 'georaster' y 'georaster-layer-for-leaflet' son necesarias.");
                 console.error("[ImportarRaster] Librerías georaster/georaster-layer no encontradas.");
                 // <<< OCULTAR Indicador en error >>>
                 if (indicator) indicator.classList.add('hidden');
                 return;
            }

            parseGeoraster(arrayBuffer)
                .then(function (geoRaster) {
                    console.log("[ImportarRaster] GeoTIFF parseado. Creando capa...");
                    const rasterLayer = new GeoRasterLayer({
                        georaster: geoRaster,
                        opacity: 0.9,
                        // Añadir marca para posible identificación futura (opcional)
                        resolution: 512, // Puedes ajustar resolución si es necesario
                        /* pixelValuesToColorFn: values => { // Para rasters de una banda
                            const value = values[0]; // Asumir primera banda
                            if (value === geoRaster.noDataValue) return null; // Transparente para NoData
                            // Lógica de coloreado simple, o usar plotty con más opciones
                            if (value < 100) return '#0000FF'; // Azul para valores bajos
                            if (value < 200) return '#00FF00'; // Verde
                            return '#FF0000'; // Rojo para altos
                        }, */
                        _isUserLayer: true, // Marcar como capa de usuario (tipo raster)
                        _originalFilename: file.name
                    });

                    // <<< Registrar en window.userLayers (opcional, pero bueno para consistencia) >>>
                    const layerId = `user_raster_${Date.now()}`;
                    rasterLayer.options._userLayerId = layerId;
                     if (typeof window.userLayers !== 'undefined') {
                          window.userLayers[layerId] = rasterLayer;
                          console.log(`[ImportarRaster] Capa raster registrada en window.userLayers con ID: ${layerId}`);
                     }

                    rasterLayer.addTo(map);
                    console.log("[ImportarRaster] Capa raster añadida al mapa.");
                    try { // fitBounds puede fallar si el raster no tiene buen extent
                         map.fitBounds(rasterLayer.getBounds());
                    } catch(fitErr) {
                         console.warn("[ImportarRaster] No se pudo ajustar la vista a los límites del raster:", fitErr);
                    }
                })
                .catch(function (error) {
                    console.error("Error al procesar el archivo GeoTIFF:", error);
                    alert(`Error procesando GeoTIFF: ${error.message || error}`);
                })
                .finally(() => {
                     // <<< OCULTAR Indicador >>>
                     if (indicator) indicator.classList.add('hidden');
                      console.log("[ImportarRaster] Procesamiento finalizado.");
                });
        };
        reader.onerror = () => {
             alert("Error al leer el archivo GeoTIFF.");
             // <<< OCULTAR Indicador >>>
             if (indicator) indicator.classList.add('hidden');
        }
        reader.readAsArrayBuffer(file);

        // Limpiar y remover input
        input.value = '';
        if (input.parentNode) input.parentNode.removeChild(input);
    };

    // Listeners para cancelación (igual que en importar_capas.js)
    input.addEventListener('cancel', () => { if (input.parentNode) input.remove(); });
    let hasInteracted = false;
    input.addEventListener('focus', () => { hasInteracted = true; }, { once: true });
    window.addEventListener('focus', () => { setTimeout(() => { if (hasInteracted && !input.files?.length && input.parentNode) { input.remove(); } }, 500); }, { once: true });

}