L.Control.ExportarGeoJson = L.Control.extend({
    options: {
        position: 'topright'
        // Podrías añadir opciones para habilitar/deshabilitar formatos si quisieras
        // exportKML: true,
        // exportGeoJSON: true
    },

    onAdd: function (map) {
        const container = L.DomUtil.create('div', 'leaflet-control leaflet-bar leaflet-control-custom');
        const icon = L.DomUtil.create('img', '', container);
        icon.src = "images/icons8-descargar-inactive.png";
        icon.title = "Export Layers (GeoJSON/KML)";
        icon.alt = "Exportar GeoJSON/KML";
        container.style.width = "34px";
        container.style.height = "34px";
        /* icon.style.width = "26px";
        icon.style.height = "26px"; */

        let isActive = false;
        this.drawnPolygon = null;
        this.vertexMarkers = [];
        this.layersWithPopups = [];

        // Inicializar modal
        this._initExportModal();

        container.onclick = () => {
            isActive = !isActive;
            icon.src = isActive ? "images/icons8-descargar-active.png" : "images/icons8-descargar-inactive.png";

            if (isActive) {
                map.getContainer().style.cursor = 'crosshair';
                this._disablePopups(map);
                this._startDrawing(map);
            } else {
                map.getContainer().style.cursor = '';
                this._enablePopups();
                this._stopDrawing(map);
            }
        };

        L.DomEvent.disableClickPropagation(container);
        return container;
    },

    _initExportModal: function() {
        this.modal = document.getElementById('exportModal');
        this.exportGeoJSON = document.getElementById('exportGeoJSON');
        this.exportKML = document.getElementById('exportKML');
        
        const closeBtn = document.querySelector('.leaflet-export-modal-close');
        const cancelBtn = document.getElementById('exportCancelBtn');
        const confirmBtn = document.getElementById('exportConfirmBtn');
        
        // Cerrar modal al hacer clic en × o Cancelar
        [closeBtn, cancelBtn].forEach(btn => {
            btn.addEventListener('click', () => {
                this.modal.style.display = 'none';
                this._stopDrawing(this._map);
            });
        });
        
        // Exportar al hacer clic en el botón Exportar
        confirmBtn.addEventListener('click', () => {
            this.modal.style.display = 'none';
            this._exportSelectedFormats();
        });
    },

    _showExportModal: function() {
        this.modal.style.display = 'block';
    },

    _exportSelectedFormats: function() {
        const features = this.getFeaturesInPolygon(this._map, this.drawnPolygon);
        
        if (features && features.length > 0) {
            const geoJsonData = { type: 'FeatureCollection', features: features };
            
            if (this.exportGeoJSON.checked) {
                try {
                    this._downloadGeoJSON(geoJsonData);
                } catch(e) {
                    console.error("Error al exportar GeoJSON:", e);
                    alert("Error al exportar a GeoJSON.");
                }
            }
            
            if (this.exportKML.checked) {
                try {
                    this._downloadKML(geoJsonData);
                } catch(e) {
                    console.error("Error al exportar KML:", e);
                    alert("Error al exportar a KML. Asegúrate de que la librería 'tokml' esté incluida.");
                }
            }
        } else {
            alert("No se encontraron capas vectoriales dentro del área seleccionada.");
        }
        
        this._stopDrawing(this._map);
    },

    _disablePopups: function (map) {
        this.layersWithPopups = []; // Asegurar que esté vacío al inicio
        map.eachLayer(layer => {
            // <<< Añadida comprobación para LayerGroup/FeatureGroup >>>
            if (layer instanceof L.LayerGroup) { // Iterar dentro de grupos
                layer.eachLayer(subLayer => {
                    if (subLayer.getPopup && subLayer.getPopup()) {
                        this.layersWithPopups.push({ layer: subLayer, content: subLayer.getPopup().getContent() });
                        subLayer.unbindPopup();
                    }
                });
            } else if (layer.getPopup && layer.getPopup()) { // Capas individuales
                this.layersWithPopups.push({ layer, content: layer.getPopup().getContent() });
                layer.unbindPopup();
            }
        });
         console.log(`[ExportControl] Popups deshabilitados para ${this.layersWithPopups.length} capas.`);
    },

    _enablePopups: function () {
        // console.log(`[ExportControl] Rehabilitando popups para ${this.layersWithPopups.length} capas.`);
        this.layersWithPopups.forEach(({ layer, content }) => {
            // <<< Añadida comprobación por si la capa fue removida mientras tanto >>>
            if (this._map.hasLayer(layer)) {
                layer.bindPopup(content);
            }
        });
        this.layersWithPopups = []; // Limpiar siempre
    },

    _startDrawing: function (map) {
        this.drawnPolygon = new L.Polygon([], { color: 'blue', weight: 2 }).addTo(map);
        map.doubleClickZoom.disable();
        map.on('click', this._addLatLng, this);
        map.on('dblclick', this._handleFinishDrawing, this); // Usar handler para prevenir zoom

        // <<< Listener de clic en polígono para cerrar (más robusto) >>>
        this.drawnPolygon.on('click', (e) => {
             // Verificar si hay suficientes puntos y si el clic fue cerca del inicio
             const latlngs = this.drawnPolygon.getLatLngs()[0];
             if (latlngs && latlngs.length > 2 && e.latlng.equals(latlngs[0], 10)) { // Tolerancia de 10px
                  console.log("[ExportControl] Click en primer vértice detectado.");
                  this._finishDrawing(map);
             } else {
                  // Permitir que el clic normal añada un punto si no fue en el inicio
                  this._addLatLng(e);
             }
        });
        console.log("[ExportControl] Iniciando dibujo de polígono.");
    },

    // <<< Nuevo handler para dblclick que previene zoom y finaliza >>>
    _handleFinishDrawing: function (e) {
        //console.log("[ExportControl] Doble clic detectado.");
        L.DomEvent.preventDefault(e.originalEvent); // Prevenir zoom
        L.DomEvent.stopPropagation(e.originalEvent); // Detener propagación
        this._finishDrawing(this._map); // Llamar a la función de finalización
    },


    _finishDrawing: function (map) {
        console.log("[ExportControl] Finalizando dibujo.");
        map.off('click', this._addLatLng, this);
        map.off('dblclick', this._handleFinishDrawing, this);
        if (this.drawnPolygon) this.drawnPolygon.off('click');

        if (!this.drawnPolygon || !this.drawnPolygon.getLatLngs()[0] || this.drawnPolygon.getLatLngs()[0].length < 3) {
            console.warn("[ExportControl] Polígono inválido o incompleto.");
            this._stopDrawing(map);
            alert("El polígono debe tener al menos 3 puntos para exportar.");
            return;
        }

        // Mostrar modal en lugar de exportar directamente
        this._showExportModal();

        // Resetear el botón del control a inactivo
        const icon = this._container.querySelector('img');
        if (icon) icon.src = "images/icons8-descargar-inactive.png";
    },

    _stopDrawing: function (map) {
        console.log("[ExportControl] Deteniendo dibujo y limpiando.");
        // Quitar listeners por si acaso
        map.off('click', this._addLatLng, this);
        map.off('dblclick', this._handleFinishDrawing, this);

        if (this.drawnPolygon) {
            this.drawnPolygon.off('click'); // Quitar listener del polígono
            map.removeLayer(this.drawnPolygon);
            this.drawnPolygon = null;
        }
        this.vertexMarkers.forEach(marker => map.removeLayer(marker));
        this.vertexMarkers = [];

        map.doubleClickZoom.enable();
        map.getContainer().style.cursor = '';
        this._enablePopups(); // Rehabilitar popups
    },

    _addLatLng: function (e) {
        // Evitar añadir puntos si el polígono ya no existe (se finalizó)
        if (!this.drawnPolygon) return;

        this.drawnPolygon.addLatLng(e.latlng);

        const vertexMarker = new L.Marker(e.latlng, {
            icon: L.divIcon({ className: 'polygon-vertex-icon', iconSize: [8, 8] }),
            interactive: false // No interactivo
        }).addTo(this._map);
        this.vertexMarkers.push(vertexMarker);
    },

    getFeaturesInPolygon: function (map, polygonLayer) {
        // <<< Añadir try-catch alrededor de toGeoJSON por si el polígono es inválido >>>
        let polygonGeoJSON;
        try {
             polygonGeoJSON = polygonLayer.toGeoJSON();
             if (!polygonGeoJSON?.geometry?.coordinates?.length || polygonGeoJSON.geometry.coordinates[0].length < 4) { // KML/GeoJSON requiere cerrar el anillo
                 console.warn("Polígono inválido para intersección (menos de 3 puntos o no cerrado).");
                 return [];
             }
        } catch (e) {
             console.error("Error al convertir polígono de dibujo a GeoJSON:", e);
             return [];
        }

        const features = [];
        map.eachLayer((layer) => {
            // Comprobar si es una capa que queremos exportar (GeoJSON o quizás otras?)
            // Y asegurarnos de que NO sea la capa del propio dibujo ni sus vértices
            if (layer instanceof L.GeoJSON && layer !== polygonLayer && !this.vertexMarkers.includes(layer)) {
                layer.eachLayer((featureLayer) => {
                     // <<< Comprobar si featureLayer es una capa válida y tiene toGeoJSON >>>
                     if (featureLayer instanceof L.Layer && typeof featureLayer.toGeoJSON === 'function') {
                         try {
                             const featureGeoJSON = featureLayer.toGeoJSON();
                             // Verificar geometría básica
                             if (featureGeoJSON?.geometry?.coordinates?.length > 0) {
                                 // Usar booleanIntersects para eficiencia
                                 if (turf.booleanIntersects(polygonGeoJSON, featureGeoJSON)) {
                                     features.push(featureGeoJSON);
                                 }
                             } // else console.warn("Feature omitido: geometría inválida.");
                         } catch (error) {
                             console.error("Error procesando feature para intersección:", featureLayer, error);
                         }
                     } // else console.warn("Capa interna no es exportable a GeoJSON:", featureLayer);
                });
            }
        });
        return features;
    },

    // <<< FUNCIÓN RENOMBRADA y recibe FeatureCollection >>>
    _downloadGeoJSON: function (geoJsonData) {
        console.log("[ExportControl] Preparando descarga GeoJSON...");
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(geoJsonData, null, 2)); // Añadido indentación
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute('download', 'exportacion_capas.geojson');
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        document.body.removeChild(downloadAnchor);
        console.log("[ExportControl] Descarga GeoJSON iniciada.");
    },

    // <<< NUEVA FUNCIÓN para KML >>>
    _downloadKML: function(geoJsonData) {
        console.log("[ExportControl] Preparando descarga KML...");
        // Verificar si la librería tokml está disponible
        if (typeof tokml === 'undefined') {
            console.error("La librería 'tokml' no está cargada. No se puede exportar a KML.");
            alert("Error: La funcionalidad KML no está disponible (falta librería 'tokml').");
            return;
        }
        try {
            // Convertir GeoJSON a KML usando la librería
            // Añadir opciones para nombre y descripción si se desea
            const kmlString = tokml(geoJsonData, {
                name: 'nombreCapa', // Campo de propiedad GeoJSON a usar como nombre del Placemark KML
                description: 'descripcionCapa', // Campo a usar como descripción
                documentName: 'Exportacion Capas LABGEOMUCV', // Nombre del documento KML
                documentDescription: 'Capas vectoriales exportadas desde el Geoportal' // Descripción del documento
            });

            // Crear Data URI para KML (MIME type correcto)
            const dataStr = 'data:application/vnd.google-earth.kml+xml;charset=utf-8,' + encodeURIComponent(kmlString);
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute('href', dataStr);
            downloadAnchor.setAttribute('download', 'exportacion_capas.kml'); // Nombre archivo .kml
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            document.body.removeChild(downloadAnchor);
            console.log("[ExportControl] Descarga KML iniciada.");
        } catch (error) {
            console.error("Error durante la conversión a KML:", error);
            alert("Ocurrió un error al generar el archivo KML.");
        }
    }
});

L.control.exportarGeoJson = function (opts) {
    return new L.Control.ExportarGeoJson(opts);
};