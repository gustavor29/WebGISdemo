if (typeof window.userLayers === 'undefined') {
    window.userLayers = {};
    console.log("[ImportarCapas] Objeto global 'window.userLayers' inicializado.");
}

let archivoCargado = null; // Variable global para almacenar el archivo cargado

function importarCapasVectoriales(map) {
    //const container = L.DomUtil.create("div", "leaflet-control leaflet-bar");
    const input = document.createElement('input');
    input.type = "file";
    input.accept = ".geojson,.zip,.kml,.kmz"; // Añadidos KML/KMZ
    input.style.display = "none"; // Oculto por defecto
    // Hacer clic en el input para abrir el diálogo de archivo
    document.body.appendChild(input); // Añadir al DOM para que funcione click()
    input.click();

    input.onchange = function (event) {
        
        //archivoCargado = file; // Guardar referencia si es necesario

        const file = event.target.files[0];
        if (!file) { console.log("[ImportarCapas] No se seleccionó archivo."); input.remove(); return; }

        // <<< INICIO: Mostrar Indicador >>>
        const indicator = document.getElementById('loading-indicator-unidades');
        const indicatorText = indicator ? indicator.querySelector('.loading-text') : null;
        if (indicator) {
            if (indicatorText) indicatorText.textContent = `Procesando ${file.name}...`;
            indicator.classList.remove('hidden');
            console.log(`[ImportarCapas] MOSTRANDO indicador para ${file.name}`);
        } else { console.error("[ImportarCapas] Indicador #loading-indicator-unidades no encontrado."); }
        // <<< FIN: Mostrar Indicador >>>

        // --- Llamar a la función de carga apropiada ---
        // Estas funciones ahora deben OCULTAR el indicador en caso de ÉXITO O ERROR
        try {
            if (file.name.toLowerCase().endsWith(".geojson")) {
                cargarGeoJSON(map, file, indicator); // Pasar indicador
            } else if (file.name.toLowerCase().endsWith(".zip")) {
                if (typeof shp === 'undefined') throw new Error("Librería 'shpjs' no encontrada.");
                cargarShapefile(map, file, indicator); // Pasar indicador
            } else if (file.name.toLowerCase().endsWith(".kml")) {
                 if (typeof toGeoJSON === 'undefined' || !toGeoJSON.kml) throw new Error("Librería 'togeojson' (kml) no encontrada.");
                 cargarKML(map, file, indicator); // Pasar indicador
            } else if (file.name.toLowerCase().endsWith(".kmz")) {
                 alert("La carga de KMZ no está implementada.");
                 throw new Error("KMZ no soportado"); // Lanzar error para que finally oculte indicador
            } else {
                alert("Formato no soportado.");
                throw new Error("Formato no soportado"); // Lanzar error
            }
        } catch (error) {
            console.error("[ImportarCapas] Error inicial:", error);
             // <<< OCULTAR Indicador en caso de error síncrono (ej. librería faltante) >>>
             if (indicator) indicator.classList.add('hidden');
             alert(error.message || "Error iniciando la carga.");
        } finally {
             // Limpiar input y removerlo
             input.value = '';
             if (input.parentNode) input.parentNode.removeChild(input); // O input.remove() en navegadores modernos
        }
    };

    // Añadir listener por si el usuario cancela la selección de archivo
    // (onchange no se dispara si no selecciona nada)
    input.addEventListener('cancel', () => {
        console.log("[ImportarCapas] Selección de archivo cancelada.");
        if (input.parentNode) input.parentNode.removeChild(input);
    });

    // Manejo de foco para detectar cancelación en algunos navegadores
    let hasInteracted = false;
    input.addEventListener('focus', () => { hasInteracted = true; }, { once: true });
    window.addEventListener('focus', () => {
         // Si el foco vuelve a la ventana principal poco después de abrir el input
         // y no hubo 'onchange', es probable que el usuario haya cancelado.
         setTimeout(() => {
             if (hasInteracted && !input.files?.length && input.parentNode) {
                  console.log("[ImportarCapas] Posible cancelación detectada por cambio de foco.");
                  input.remove();
             }
         }, 500); // Esperar un poco
    }, { once: true });
    // Opcional: Remover el input del DOM después de usarlo si se crea dinámicamente
    // container.removeChild(input); // O hacerlo dentro del onchange

    // Nueva función para KML/KMZ
    function cargarKML(map, file, indicator) { // <-- Añadido indicator
        const reader = new FileReader();
        reader.onload = function (event) {
            try {
                const kmlContent = event.target.result;
                const parser = new DOMParser();
                const kmlDoc = parser.parseFromString(kmlContent, "text/xml");
                const geojson = toGeoJSON.kml(kmlDoc);
                agregarCapaVectorial(map, geojson, null, file.name);
            } catch (error) {
                 console.error("Error procesando KML:", error); alert(`Error KML: ${error.message}`);
            } finally {
                 // <<< OCULTAR Indicador >>>
                 if (indicator) indicator.classList.add('hidden');
            }
        };
        reader.onerror = () => {
            alert("Error al leer KML.");
            // <<< OCULTAR Indicador >>>
            if (indicator) indicator.classList.add('hidden');
        };
        reader.readAsText(file);
    }

    function cargarGeoJSON(map, file, indicator) { // <-- Añadido indicator
        const reader = new FileReader();
        reader.onload = function (event) {
            try {
                const geojson = JSON.parse(event.target.result);
                agregarCapaVectorial(map, geojson, null, file.name);
            } catch (error) {
                 console.error("Error parseando GeoJSON:", error); alert(`Error GeoJSON: ${error.message}`);
            } finally {
                 // <<< OCULTAR Indicador >>>
                 if (indicator) indicator.classList.add('hidden');
            }
        };
        reader.onerror = () => {
            alert("Error al leer GeoJSON.");
            // <<< OCULTAR Indicador >>>
            if (indicator) indicator.classList.add('hidden');
        };
        reader.readAsText(file);
    }

    function cargarShapefile(map, file, indicator) { // <-- Añadido indicator
        const reader = new FileReader();
        reader.onload = function (event) {
            const fileContent = event.target.result;
            shp(fileContent)
                .then(function (geojson) {
                    agregarCapaVectorial(map, geojson, null, file.name);
                })
                .catch(function (error) {
                    console.error("Error procesando Shapefile:", error); alert(`Error Shapefile: ${error.message || error}`);
                })
                .finally(() => { // Usar finally en la promesa
                     // <<< OCULTAR Indicador >>>
                     if (indicator) indicator.classList.add('hidden');
                });
        };
        reader.onerror = () => {
            alert("Error al leer Shapefile (ZIP).");
            // <<< OCULTAR Indicador >>>
            if (indicator) indicator.classList.add('hidden');
        };
        reader.readAsArrayBuffer(file);
    }

    function agregarCapaVectorial(map, geojson, filepath = null, originalFilename = 'capa_importada') {
        // Validar GeoJSON básico
        if (!geojson || !['FeatureCollection', 'Feature'].includes(geojson.type)) {
            console.error("[ImportarCapas] Datos GeoJSON inválidos o vacíos.", geojson);
            alert("Los datos del archivo importado no son un GeoJSON válido.");
            return null; // No añadir nada
        }
    
        const randomColor = () => {
            const letters = "0123456789ABCDEF"; let color = "#";
            for (let i = 0; i < 6; i++) color += letters[Math.floor(Math.random() * 16)];
            return color;
        };
    
        const style = { color: randomColor(), fillOpacity: 0.7, weight: 2 };
    
        // Crear capa GeoJSON
        const vectorLayer = L.geoJSON(geojson, {
            style: style,
            pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
                radius: 6, fillColor: randomColor(), color: "#000",
                weight: 1, opacity: 1, fillOpacity: 0.8
            }),
            // <<< AÑADIR PROPIEDADES PARA SESIÓN >>>
            _isUserLayer: true,       // Marca como capa de usuario
            _userStyle: style,        // Guarda el estilo aplicado
            _originalFilePath: filepath, // Guarda la ruta si la tuviéramos
            _originalFilename: originalFilename // <<< NUEVO: Guardar nombre original
        });
    
        vectorLayer.addTo(map);
        console.log(`[ImportarCapas] Capa '${originalFilename}' añadida al mapa.`);
    
        // <<< INICIO: Registrar en window.userLayers >>>
        // Generar un ID único para esta capa basado en timestamp
        const layerId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        window.userLayers[layerId] = vectorLayer; // Añadir al objeto global
        vectorLayer.options._userLayerId = layerId; // Guardar el ID en la propia capa si se necesita
        console.log(`[ImportarCapas] Capa registrada en window.userLayers con ID: ${layerId}`);
        // <<< FIN: Registrar en window.userLayers >>>
    
        return vectorLayer; // Devolver la capa por si se necesita
    }
    
}