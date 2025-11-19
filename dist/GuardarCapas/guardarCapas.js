function guardarCapas(map) {
    if (!archivoCargado) {
        alert("No hay ninguna capa cargada para guardar.");
        return;
    }

    // Mostrar el modal para guardar la capa
    mostrarContenedorGuardar(map, archivoCargado.name);
}
function mostrarContenedorGuardar(map, fileName) {
    // Extraer la extensión del archivo cargado
    const extension = fileName.split(".").pop();

    // Pre-llenar el campo "Nombre del archivo" (sin la extensión)
    document.getElementById("nombreArchivoInput").value = fileName.replace(`.${extension}`, "");

    // Obtener las categorías desde el backend (Node.js)
    fetch("/api/categorias")
        .then(response => response.json())
        .then(data => {
            const categoriaSelect = document.getElementById("categoriaSelect");
            categoriaSelect.innerHTML = "";

            // Agregar una opción por defecto
            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.text = "Seleccione una categoría";
            defaultOption.disabled = true;
            defaultOption.selected = true;
            categoriaSelect.appendChild(defaultOption);

            // Llenar el Dropdown con las categorías
            data.forEach(categoria => {
                const option = document.createElement("option");
                option.value = categoria;
                option.text = categoria;
                categoriaSelect.appendChild(option);
            });
        })
        .catch(error => {
            console.error("Error al obtener las categorías:", error);
        });

    // Mostrar el modal
    const modal = new bootstrap.Modal(document.getElementById("guardarCapaModal"));
    modal.show();

    // Evento para confirmar
    document.getElementById("confirmarGuardarBtn").onclick = function () {
        const categoria = document.getElementById("categoriaSelect").value;
        const nombreArchivo = document.getElementById("nombreArchivoInput").value;
        const descripcion = document.getElementById("descripcionTextarea").value;

        // Validar que se hayan ingresado todos los datos
        if (!categoria || !nombreArchivo || !descripcion) {
            alert("Por favor, complete todos los campos.");
            return;
        }

        // Agregar la extensión original al nombre del archivo
        const nombreArchivoConExtension = `${nombreArchivo}.${extension}`;

        // Enviar los datos al backend para guardar el archivo
        guardarArchivo(categoria, nombreArchivoConExtension, descripcion, archivoCargado)
            .then(response => {
                if (response.ok) {
                    alert("Archivo guardado correctamente.");
                    modal.hide(); // Ocultar el modal
                } else {
                    alert("Error al guardar el archivo.");
                }
            })
            .catch(error => {
                console.error("Error:", error);
                alert("Error al guardar el archivo.");
            });
    };
}

// Función para guardar el archivo en el backend
function guardarArchivo(categoria, nombreArchivo, descripcion, fileName) {
    const formData = new FormData();
    formData.append("categoria", categoria);
    formData.append("nombreArchivo", nombreArchivo);
    formData.append("descripcion", descripcion);
    formData.append("archivo", archivoCargado);

    return fetch("/api/guardar-archivo", {
        method: "POST",
        body: formData,
    });
}