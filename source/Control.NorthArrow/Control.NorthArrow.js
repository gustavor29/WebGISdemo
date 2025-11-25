// =====================================================
// Archivo: L.Control.NorthArrow.js (o añadir a index.js)
// Define un control personalizado para mostrar un Norte
// ======================================================

L.Control.NorthArrow = L.Control.extend({
    options: {
        position: 'topright', // Posición por defecto
        imageUrl: 'images/compass-north-arrow.png', // <<< RUTA A TU IMAGEN DE BRÚJULA
        size: 90 // Tamaño en píxeles (ancho y alto)
    },

    onAdd: function (map) {
        // Crear el contenedor principal para el control
        // Se añade la clase 'leaflet-control-north-arrow' para estilizarlo con CSS
        const container = L.DomUtil.create('div', 'leaflet-control-north-arrow leaflet-control');

        // Crear el elemento de imagen
        const img = L.DomUtil.create('img', '', container);

        // Configurar la imagen
        img.src = this.options.imageUrl;
        img.alt = 'Flecha de Norte';
        img.style.width = `${this.options.size}px`;
        img.style.height = `${this.options.size}px`;
        img.style.cursor = 'default'; // El cursor no debe cambiar sobre el norte

        // Evitar que los clics en el control interactúen con el mapa (importante)
        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.disableScrollPropagation(container);

        console.log("[NorthArrow] Control de Norte añadido al mapa.");

        return container;
    },

    onRemove: function(map) {
        // No se necesita ninguna limpieza especial aquí
        console.log("[NorthArrow] Control de Norte removido del mapa.");
    }
});

// --- Factory Function ---
// Permite crear el control con L.control.northArrow(...)
L.control.northArrow = function (options) {
    return new L.Control.NorthArrow(options);
};