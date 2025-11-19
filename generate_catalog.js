// ================================================
// Archivo: generate_catalog.js
// Versión completa y corregida para detectar GeoJSON, ZIP, e Índices.
// ================================================

const fs = require("fs");
const path = require("path");

// --- Configuración de Rutas ---
// Apuntar a la ruta de datos correcta. Ajusta si es necesario.
// Si los datos están en D: en producción pero en C: en desarrollo,
// podrías usar una variable de entorno, pero por ahora usamos la ruta de desarrollo.
//const BASE_PATH = path.join('C:', 'Proyectos', 'Nuevos clientes', 'portafolio', 'data'); // Para tu entorno de desarrollo
const BASE_PATH = path.join(__dirname, 'data');

// const BASE_PATH = path.join('D:', 'GeoVisor', 'data'); // Para el servidor de producción
const CATALOG_FILE_PATH = path.join(BASE_PATH, "catalog.json");

console.log(`[INFO] Iniciando generación de catálogo...`);
console.log(`[INFO] Directorio base de datos OBJETIVO: ${BASE_PATH}`);

function generateCatalog() {
    const categorias = {};
    // husos se usa solo para determinar el 'areaIndice' en cargarCapas.js,
    // por lo que no es estrictamente necesario aquí, pero lo mantenemos por si acaso.
    const husos = ["H18", "H19", "H20"];

    try {
        if (!fs.existsSync(BASE_PATH)) {
            throw new Error(`El directorio base no existe: ${BASE_PATH}`);
        }
        const items = fs.readdirSync(BASE_PATH);

        items.forEach((item) => {
            if (item.toLowerCase() === 'catalog.json') return; // Ignorar el catálogo, insensible a mayúsculas/minúsculas

            const itemPath = path.join(BASE_PATH, item);
            let stats;
            try { stats = fs.statSync(itemPath); } 
            catch (statError) { console.error(`[ERROR] No se pudo leer el estado de '${itemPath}':`, statError); return; }

            // --- Procesar SOLO si es un directorio (una categoría) ---
            if (stats.isDirectory()) {
                const categoria = item;
                console.log(`[DEBUG] Procesando categoría: ${categoria}`);
                categorias[categoria] = { vector: [], raster: [], tiles: [] };

                // --- Procesar subcarpeta 'vector' ---
                const vectorPath = path.join(itemPath, "vector");
                if (fs.existsSync(vectorPath) && fs.statSync(vectorPath).isDirectory()) {
                    const vectorFiles = fs.readdirSync(vectorPath);
                    vectorFiles.forEach(file => {
                        const filePath = path.join(vectorPath, file);
                        try {
                            if (fs.statSync(filePath).isFile()) { // Asegurar que es un archivo
                                const lowerCaseFile = file.toLowerCase();
                                const nombreSinExtension = path.parse(file).name;
                                let formato = null;

                                // Determinar el formato
                                if (lowerCaseFile.endsWith(".geojson")) { formato = "geojson"; } 
                                else if (lowerCaseFile.endsWith(".zip")) { formato = "shapefile_zip"; }
                                // Podrías añadir KML aquí si quisieras: else if (lowerCaseFile.endsWith(".kml")) { formato = "kml"; }

                                // Si es un formato soportado, procesarlo
                                if (formato) {
                                    if (file.includes(".metadata.")){ // Evitar archivos de metadatos
                                        return;
                                    }
                                    
                                    // Detección genérica de si es una capa de índice
                                    const esIndice = nombreSinExtension.toLowerCase().includes('indice');

                                    // Añadir la entrada al catálogo
                                    categorias[categoria].vector.push({
                                        nombre: nombreSinExtension,
                                        ruta: `/data/${categoria}/vector/${file}`, // URL relativa
                                        formato: formato,
                                        tipo: esIndice ? "indice" : "vector"
                                    });
                                     console.log(`[DEBUG]   Añadido: ${file} (formato: ${formato}, tipo: ${esIndice ? "indice" : "vector"})`);
                                } // else console.log(`[DEBUG]   Omitiendo formato no soportado: ${file}`);
                            }
                        } catch (fileStatError) { console.error(`[ERROR] No se pudo leer el estado de '${filePath}':`, fileStatError); }
                    }); // Fin forEach vectorFiles
                } // Fin if vectorPath existe

                // --- Procesar 'raster' (sin cambios, placeholder) ---
                const rasterPath = path.join(itemPath, "raster");
                if (fs.existsSync(rasterPath)) { /* ... tu lógica para rasters ... */ }

                // --- Procesar 'tiles' (sin cambios) ---
                const tilesPath = path.join(itemPath, "tiles");
                if (fs.existsSync(tilesPath)) { /* ... tu lógica para tiles ... */ }

                // Eliminar categoría si resultó vacía
                if (categorias[categoria].vector.length === 0 && categorias[categoria].raster.length === 0 && categorias[categoria].tiles.length === 0) {
                    // console.log(`[DEBUG] Eliminando categoría vacía: ${categoria}`);
                    delete categorias[categoria];
                }

            } // Fin if (stats.isDirectory())
        }); // Fin forEach items

        // --- Escribir el catálogo al archivo ---
        console.log(`[INFO] Escribiendo catálogo en: ${CATALOG_FILE_PATH}`);
        try {
            const catalogJsonString = JSON.stringify(categorias, null, 2);
            fs.writeFileSync(CATALOG_FILE_PATH, catalogJsonString);
            console.log(`✅ [EXITO] Catálogo generado exitosamente.`);
        } catch (writeError) {
             console.error(`❌ [ERROR FATAL] No se pudo escribir el archivo de catálogo:`, writeError);
        }

    } catch (generalError) {
         console.error("❌ [ERROR FATAL] Ocurrió un error inesperado:", generalError);
    }
}

// Ejecutar la función
generateCatalog();

console.log("[INFO] Script generate_catalog.js finalizado.");