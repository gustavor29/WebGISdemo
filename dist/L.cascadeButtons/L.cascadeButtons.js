L.Control.CascadeButtons = L.Control.extend({
    options: {
        position: "topright", // Cambia a "topleft" si lo deseas
    },

    onAdd: function (map) {
        const container = L.DomUtil.create("div", "leaflet-control-cascade leaflet-bar");

        // Botón principal (padre)
        const parentButton = L.DomUtil.create("button", "cascade-btn-parent", container);
        parentButton.title = "Import Layers";
        const parentIcon = L.DomUtil.create("img", "", parentButton);
        parentIcon.src = "images/upload.png";
        parentIcon.alt = "Controles de Importación";

        // Contenedor de botones hijos
        const childContainer = L.DomUtil.create("div", "cascade-btn-children", container);
        childContainer.style.display = "none";

        // Botón para importar capas vectoriales
        const vectorButton = L.DomUtil.create("button", "cascade-btn-child", childContainer);
        vectorButton.title = "Import Vector Layer";
        const vectorIcon = L.DomUtil.create("img", "", vectorButton);
        vectorIcon.src = "images/vector.png";
        vectorIcon.alt = "Import Vector Layer";

        // Botón para importar capas raster
        const rasterButton = L.DomUtil.create("button", "cascade-btn-child", childContainer);
        rasterButton.title = "Import Raster Layer";
        const rasterIcon = L.DomUtil.create("img", "", rasterButton);
        rasterIcon.src = "images/raster.png";
        rasterIcon.alt = "Import Raster Layer";

        // Detectar posición del control en el mapa
        const controlPosition = map._controlCorners[this.options.position];
        if (this.options.position === "topright") {
            childContainer.classList.add("expand-left");
        } else {
            childContainer.classList.add("expand-right");
        }

        // Evento para expandir/contraer los botones hijos
        parentButton.onclick = () => {
            if (childContainer.style.display === "none") {
                childContainer.style.display = "flex";
            } else {
                childContainer.style.display = "none";
            }
        };

        // Evento para importar capas vectoriales
        vectorButton.onclick = function () {
            importarCapasVectoriales(map);
            childContainer.style.display = "none";
        };

        // Evento para importar capas raster
        rasterButton.onclick = function () {
            importarCapasRaster(map);
            childContainer.style.display = "none";
        };

        
                // --- Código para verificar admin y crear botón Guardar ---

                console.log("CascadeButtons: Verificando acceso de administrador...");

                fetch('/api/check-admin-access') // Usa la ruta relativa
                    .then(response => {
                        // Verificar si la respuesta de la red fue exitosa
                        if (!response.ok) {
                            // Lanzar un error para ser capturado por .catch()
                            throw new Error(`Error de red al verificar admin: ${response.status} ${response.statusText}`);
                        }
                        // Parsear la respuesta JSON (esperamos { isAdmin: true/false })
                        return response.json();
                    })
                    .then(data => {
                        console.log("CascadeButtons: Respuesta de /api/check-admin-access:", data);
        
                        // Verificar la propiedad 'isAdmin' en la respuesta
                        if (data && data.isAdmin === true) {
                            console.log("CascadeButtons: Acceso de administrador confirmado. Creando botón Guardar...");
        
                            // --- Crear el botón Guardar ---
                            // (Este es tu código original para crear el botón, ahora dentro del if)
                            const saveButton = L.DomUtil.create("button", "cascade-btn-child", childContainer);
                            saveButton.title = "Save Layer"; // Tooltip
                            const saveIcon = L.DomUtil.create("img", "", saveButton);
                            saveIcon.src = "images/save.png"; // Asegúrate que la ruta sea correcta desde index.html
                            saveIcon.alt = "Guardar Capa";
        
                            // --- Asignar evento click ---
                            // Asegúrate de que la función 'guardarCapas' y la variable 'map'
                            // estén definidas y accesibles en este scope.
                            saveButton.onclick = function () {
                                console.log("Botón Guardar Capa presionado.");
                                if (typeof guardarCapas === 'function') {
                                    guardarCapas(map); // Llama a la función que maneja el guardado
                                    // Considera si realmente quieres ocultar el contenedor aquí.
                                    // Si childContainer es solo para este botón, quizás no sea necesario.
                                    // Si el contenedor padre debe colapsarse, hazlo explícitamente.
                                    // childContainer.style.display = "none";
                                } else {
                                    console.error("La función 'guardarCapas' no está definida o accesible.");
                                    alert("Error: No se pudo ejecutar la acción de guardar.");
                                }
                            };
        
                            // --- Consideración sobre childContainer.style.display ---
                            // El código original ocultaba childContainer aquí y también fuera del if,
                            // lo cual podría ser incorrecto. La lógica de visibilidad del botón/contenedor
                            // probablemente debería manejarse por la lógica principal del Cascade Button
                            // (ej. mostrar los hijos cuando se hace clic en el botón padre).
                            // Elimina las líneas `childContainer.style.display = "none";` de aquí
                            // a menos que tengas una razón específica para ocultar inmediatamente
                            // el contenedor después de añadir el botón.
        
                            console.log("CascadeButtons: Botón Guardar creado y configurado.");
        
                        } else {
                            // Si data.isAdmin es false o la respuesta no es la esperada
                            console.log("CascadeButtons: Acceso de administrador NO concedido. El botón Guardar no se creará.");
                        }
                    })
                    .catch(error => {
                        // Capturar errores de red o del parseo JSON
                        console.error("CascadeButtons: Error durante la verificación de acceso de administrador:", error);
                    });

        L.DomEvent.disableClickPropagation(container);
        return container;
    },

    onRemove: function () {
        // Nada que limpiar aquí
    },
});

L.control.cascadeButtons = function (opts) {
    return new L.Control.CascadeButtons(opts);
};