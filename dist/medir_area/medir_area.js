L.Control.MedirArea = L.Control.extend({
    onAdd: function (map) {
        // <<< GUARDAR REFERENCIA AL MAPA >>>
        this._map = map; 

        const container = L.DomUtil.create('div', 'leaflet-control leaflet-bar leaflet-control-custom');
        const icon = L.DomUtil.create('img', '', container);
        icon.src = "images/icons8-area-inactive.png";
        icon.title = "Area Measurement";
        icon.alt = "Area Measurement";
        container.style.width = "34px";
        container.style.height = "34px";
        icon.style.width = "26px";
        icon.style.height = "26px";

        let isEnabled = false;
        this._drawControl = null; // <<< Inicializar drawControl aquí
        this._drawnPolygon = null; // <<< Inicializar drawnPolygon aquí
        this._isEnabled = false; // <<< Usar propiedad interna para estado

        container.onclick = () => {
            this._isEnabled = !this._isEnabled; // Usar la propiedad interna
            icon.src = this._isEnabled ? "images/icons8-area-active.png" : "images/icons8-area-inactive.png";

            if (this._isEnabled) {
                this._startMeasuring(); // No necesita pasar map, ya lo tiene en this._map
            } else {
                this._stopMeasuring(); // No necesita pasar map
            }
        };

        L.DomEvent.disableClickPropagation(container);
        return container;
    },

    _startMeasuring: function () {
        // <<< Usar this._map >>>
        const map = this._map;
        console.log("[MedirArea] Iniciando medición...");
        this._isEnabled = true; 

        // Crear el control de dibujo si no existe
        if (!this._drawControl) {
            this._drawControl = new L.Draw.Polygon(map, {
                showArea: false, // El tooltip lo mostrará
                repeatMode: false, // No repetir modo
                shapeOptions: {
                    color: '#3388ff',
                    weight: 4
                }
                // Podrías añadir allowIntersection: false si no quieres polígonos auto-intersectantes
            });
        }


        // Desactivar tooltips de Leaflet.Draw si se desea (opcional)
        L.drawLocal.draw.handlers.polygon.tooltip.start = '';
        L.drawLocal.draw.handlers.polygon.tooltip.cont = '';
        L.drawLocal.draw.handlers.polygon.tooltip.end = '';
        
        // Añadir listener para CUANDO SE CREA un polígono
        // El tercer argumento 'this' asegura que onPolygonCreated se llame con el contexto correcto
        map.on(L.Draw.Event.CREATED, this.onPolygonCreated, this);

        // Habilitar el modo de dibujo
        this._drawControl.enable();
        console.log("[MedirArea] Modo de dibujo habilitado.");
    },

    _stopMeasuring: function () {
         // <<< Usar this._map >>>
        const map = this._map;
        console.log("[MedirArea] Deteniendo medición...");
        this._isEnabled = false; // Asegurar estado interno

        // Deshabilitar el control de dibujo si existe
        if (this._drawControl) {
            this._drawControl.disable();
            console.log("[MedirArea] Modo de dibujo deshabilitado.");
        }
        // Quitar el listener de CREATED
        map.off(L.Draw.Event.CREATED, this.onPolygonCreated, this);

        // Eliminar el último polígono dibujado y su tooltip si existen
        if (this._drawnPolygon) {
            map.removeLayer(this._drawnPolygon);
            this._drawnPolygon = null; // Resetear referencia
            console.log("[MedirArea] Último polígono dibujado eliminado.");
        }
    },

    // onRemove ahora llama a _stopMeasuring para limpiar todo
    onRemove: function (map) {
        console.log("[MedirArea] Control removido del mapa.");
        this._stopMeasuring(); // Asegura que todo se deshabilite y limpie
    },

    // <<< onPolygonCreated CORREGIDO para usar this._map >>>
    onPolygonCreated: function (e) {
        console.log("[MedirArea] Polígono creado:", e);
        const layer = e.layer;

        // Si ya existe un polígono dibujado por esta instancia, lo elimina primero.
        if (this._drawnPolygon) {
            console.log("[MedirArea] Eliminando polígono anterior.");
            this._map.removeLayer(this._drawnPolygon); // <<< Usar this._map >>>
        }

        // Guarda la referencia al nuevo polígono
        this._drawnPolygon = layer;

        const latlngs = layer.getLatLngs()[0]; // Asume polígono simple

        if (!latlngs || latlngs.length < 3) {
             console.warn("[MedirArea] Polígono creado inválido (menos de 3 puntos).");
             return; // No hacer nada si el polígono es inválido
        }

        // --- Cálculo del Perímetro ---
        let perimetro = 0;
        for (let i = 0; i < latlngs.length; i++) {
            let p1 = latlngs[i];
            let p2 = latlngs[(i + 1) % latlngs.length]; // Conectar último con primero
            perimetro += this._map.distance(p1, p2); // <<< Usar this._map.distance para cálculo geodésico >>>
        }
        const perimetroKm = (perimetro / 1000).toFixed(2); // Convertir a km y formatear


        // --- Cálculo del Área ---
        // L.GeometryUtil.geodesicArea es correcto para área geodésica
        const areaMeters = L.GeometryUtil.geodesicArea(latlngs);
        const areaKilometers = (areaMeters / 1e6).toFixed(2); // Convertir a km² y formatear

        // --- Crear y Mostrar Tooltip ---
        const resultadoHTML = `
            Área: ${areaKilometers} km²<br>
            Perímetro: ${perimetroKm} km
        `;
        layer.bindTooltip(resultadoHTML, {
                permanent: true,      // Siempre visible
                direction: 'center',  // Posición relativa al centro
                className: 'result-tooltip', // Clase CSS para estilo personalizado
                sticky: true          // Que siga al polígono si se mueve (si fuera editable)
            })
            // .openTooltip(); // No necesitas openTooltip con permanent:true

        // <<< Añadir la capa al mapa usando this._map >>>
        console.log("[MedirArea] Añadiendo polígono final al mapa.");
        this._drawnPolygon.addTo(this._map); // <<< USA this._map AQUÍ >>>

        // Opcional: Deshabilitar el modo de dibujo inmediatamente después de crear uno
        // this._stopMeasuring(); // Descomenta si quieres que se detenga después de dibujar 1 polígono
        // Si no lo descomentas, el usuario tendría que hacer clic en el botón de nuevo para detener.
    }

});

L.control.medirArea = function (options) {
    return new L.Control.MedirArea(options);
};
