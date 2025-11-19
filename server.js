const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const multer = require("multer");

const app = express();
app.use(cors());

app.set('trust proxy', 1);
// Ruta base (relativa y correcta para producción/desarrollo)
//const BASE_PATH = path.join('C:', 'Proyectos', 'Nuevos clientes', 'portafolio', 'data'); // Para tu entorno de desarrollo
const BASE_PATH = path.join(__dirname, "data");
// Ruta al archivo de catálogo generado
const CATALOG_FILE_PATH = path.join(BASE_PATH, "catalog.json");

console.log(`INFO: Servidor iniciado. Usando BASE_PATH: ${BASE_PATH}`);
console.log(`INFO: Esperando catálogo en: ${CATALOG_FILE_PATH}`);

// --- GET /api/check-admin-access ---
/* app.get('/api/check-admin-access', (req, res) => {
    // Obtener la IP del cliente. req.ip usará X-Forwarded-For gracias a 'trust proxy'.
    const clientIp = req.ip;
    // Como fallback, aunque req.ip debería funcionar con 'trust proxy'
    const remoteAddress = req.connection?.remoteAddress;

    const localhostIps = ['127.0.0.1', '::1'];       // IPs de localhost (IPv4 y IPv6)
    const serverPublicIp = "190.169.101.231";     // IP pública FIJA del servidor
    const otherAllowedIps = []; // Añade aquí otras IPs específicas si necesitas permitir otros administradores remotos

    // Determinar la IP efectiva a verificar
    let effectiveClientIp = clientIp || remoteAddress;
    console.log(`Check Admin Access: Solicitud desde IP (req.ip): ${clientIp}, Remote Address: ${remoteAddress}, Effective IP: ${effectiveClientIp}`);

    // Normalizar la IP de localhost IPv6 si es necesario
    if (effectiveClientIp === '::ffff:127.0.0.1') {
        effectiveClientIp = '127.0.0.1';
    }
    if (effectiveClientIp === '::1') {
        // Puedes mantenerlo como ::1 si comparas con ::1, o decidir si lo tratas igual que 127.0.0.1
        // La comparación actual ya incluye '::1' en localhostIps.
    }


    // Verificar si la IP coincide con localhost, la IP pública del servidor u otras IPs permitidas
    const isLocalhost = localhostIps.includes(effectiveClientIp);
    const isServerPublicIp = effectiveClientIp === serverPublicIp;
    const isOtherAllowedIp = otherAllowedIps.includes(effectiveClientIp);

    const isAdmin = isLocalhost || isServerPublicIp || isOtherAllowedIp;

    if (isAdmin) {
        console.log(`Check Admin Access: Acceso de administrador CONCEDIDO para IP ${effectiveClientIp}`);
        res.json({ isAdmin: true });
    } else {
        console.log(`Check Admin Access: Acceso de administrador DENEGADO para IP ${effectiveClientIp}`);
        res.json({ isAdmin: false });
    }
}); */

// Servir archivos estáticos (incluyendo el catálogo y los datos)
app.use("/data", express.static(BASE_PATH));

// Servir tiles con rutas específicas (más limpio)
app.use("/tiles/", express.static(path.join(BASE_PATH, "Cartography", "tiles")));
app.use("/tiles/H18", express.static(path.join(BASE_PATH, "Mapas Topograficos H18", "tiles")));
app.use("/tiles/H19", express.static(path.join(BASE_PATH, "Mapas Topograficos H19", "tiles")));
app.use("/tiles/H20", express.static(path.join(BASE_PATH, "Mapas Topograficos H20", "tiles")));

// <<< INICIO: AÑADIR RUTAS PARA TILES CREOLE >>>
// OJO: La estructura de carpetas que mencionaste es D:\GeoVisor\data\Geologia\tiles\Creole_50k
// El nombre del directorio es "Geologia" y dentro está "tiles".
// El nombre del mapa está DENTRO de Creole_50k
// Por lo tanto, serviremos la carpeta 'tiles' completa de 'Geologia'

// Esto hará que una URL como /geologia_tiles/Creole_50k/[nombre_mapa]/{z}/{x}/{y}.png
// apunte a D:\GeoVisor\data\Geologia\tiles\Creole_50k\[nombre_mapa]\{z}\{x}\{y}.png
app.use("/tiles/Creole_50k", express.static(path.join(BASE_PATH, "Geologia", "tiles", "Creole_50k")));
app.use("/tiles/Creole_100k", express.static(path.join(BASE_PATH, "Geologia", "tiles", "Creole_100k")));
console.log(`[INFO] Sirviendo tiles de Creole 50k y 100k en las rutas /tiles/Creole_...`);
// <<< FIN: AÑADIR RUTAS PARA TILES CREOLE >>>

// --- Endpoint /api/capas MODIFICADO ---
app.get("/api/capas", (req, res) => {
    console.log("Petición recibida en /api/capas");
    // Verificar si el archivo de catálogo existe
    if (!fs.existsSync(CATALOG_FILE_PATH)) {
        console.error("Error: El archivo catalog.json no existe.");
        // Podrías intentar generarlo aquí si quieres, o simplemente devolver error
        // generateCatalog(); // Ojo: generateCatalog es síncrono, podría bloquear
        return res.status(404).json({ error: "Catálogo de capas no encontrado. Ejecute el script de generación." });
    }

    // Leer el archivo de catálogo (usaremos síncrono aquí por simplicidad, es rápido leer un archivo)
    try {
        const catalogData = fs.readFileSync(CATALOG_FILE_PATH, "utf8");
        const catalogJson = JSON.parse(catalogData); // Parsear el JSON
        console.log("Catálogo leído y parseado correctamente.");
        res.json(catalogJson); // Enviar el catálogo como respuesta
    } catch (error) {
        console.error("Error leyendo o parseando catalog.json:", error);
        return res.status(500).json({ error: "Error interno al procesar el catálogo de capas." });
    }
});

// --- RESTO DE server.js (sin la lógica de escaneo en /api/capas) ---

// Ruta para obtener las categorías (AHORA LEE DEL CATÁLOGO)
app.get("/api/categorias", (req, res) => {
     console.log("Petición recibida en /api/categorias");
     if (!fs.existsSync(CATALOG_FILE_PATH)) {
         return res.status(404).json({ error: "Catálogo no encontrado." });
     }
     try {
         const catalogData = fs.readFileSync(CATALOG_FILE_PATH, "utf8");
         const catalogJson = JSON.parse(catalogData);
         const categorias = Object.keys(catalogJson); // Obtener solo los nombres de las categorías
         res.json(categorias);
     } catch (error) {
         console.error("Error procesando catálogo para /api/categorias:", error);
         return res.status(500).json({ error: "Error al obtener categorías." });
     }
});


// Configurar multer (igual que antes)
// ¡ASEGÚRATE DE TENER SOLO UNA DEFINICIÓN DE ESTA RUTA!
const upload = multer({ dest: path.join(__dirname, "uploads") }); // Usar __dirname para uploads temporales

// Ruta para guardar archivo (AÑADIR LLAMADA PARA REGENERAR CATÁLOGO)
/* app.post("/api/guardar-archivo", upload.single("archivo"), (req, res) => {
    
    const clientIp = req.ip || req.connection?.remoteAddress;
    // IPs de localhost (IPv4 y IPv6)
    const localhostIps = ['127.0.0.1', '::1'];
    // IP pública FIJA del servidor
    const serverPublicIp = "190.169.101.231";

    console.log(`Intento de carga desde IP: ${clientIp}`);

    // Permitir si es localhost O la IP pública específica del servidor
    const isAdmin = localhostIps.includes(clientIp) || clientIp === serverPublicIp;

    if (!isAdmin) {
         console.warn(`Acceso DENEGADO para guardar archivo desde IP: ${clientIp}`);
         // Limpiar archivo temporal si existe
         if (req.file && req.file.path && fs.existsSync(req.file.path)) {
             fs.unlinkSync(req.file.path);
         }
         return res.status(403).json({ error: "Acceso denegado. Operación permitida solo desde el servidor." });
    }
    console.log(`Acceso PERMITIDO para guardar archivo desde IP: ${clientIp}`);

    const { categoria, nombreArchivo  } = req.body; // Descripcion no se usa en el guardado de archivo?
    const archivoCargado = req.file;

    if (!categoria || !nombreArchivo || !archivoCargado) {
         // Limpiar archivo temporal si existe
         if (archivoCargado && archivoCargado.path && fs.existsSync(archivoCargado.path)) {
             fs.unlinkSync(archivoCargado.path);
         }
        return res.status(400).json({ error: "Faltan datos requeridos (categoría, nombreArchivo, archivo)" });
    }

    // Asegúrate que el nombre de archivo termine en .geojson (o el tipo esperado)
    const targetFileName = nombreArchivo.endsWith('.geojson') ? nombreArchivo : `${nombreArchivo}.geojson`;
    const destinoDir = path.join(BASE_PATH, categoria, "vector");
    const archivoDestino = path.join(destinoDir, targetFileName);

    try {
        // Crear la carpeta de destino si no existe
        if (!fs.existsSync(destinoDir)) {
            fs.mkdirSync(destinoDir, { recursive: true });
             console.log(`Directorio creado: ${destinoDir}`);
        }

        // Mover el archivo cargado (rename es más eficiente que copy/unlink)
        fs.renameSync(archivoCargado.path, archivoDestino);
        console.log(`Archivo guardado en: ${archivoDestino}`);

        // // Guardar metadatos (si aplica)
        // if (descripcion) {
        //     const metadataPath = path.join(destinoDir, `${targetFileName}.metadata.txt`);
        //     fs.writeFileSync(metadataPath, descripcion);
        //     console.log(`Metadatos guardados para: ${targetFileName}`);
        // }

        // --- ¡IMPORTANTE! Regenerar el catálogo DESPUÉS de guardar ---
        console.log("Archivo guardado, iniciando regeneración del catálogo...");
        // Llamar a la función directamente (es síncrona)
        // Necesitas exportarla de generate_catalog.js o copiar la lógica aquí
        // Opción 1: Copiar lógica (simple para empezar)
        try {
             generateCatalogInternal(); // Llamar a la función de generación
             console.log("Catálogo regenerado después de guardar archivo.");
        } catch (genError) {
             console.error("Error regenerando catálogo después de guardar:", genError);
             // El archivo se guardó, pero el catálogo no se actualizó.
             // Devolver éxito parcial o advertencia.
             return res.status(207).json({ success: true, warning: "Archivo guardado, pero hubo un error actualizando el catálogo." });
        }
        // -----------------------------------------------------------

        res.json({ success: true, message: "Archivo guardado y catálogo actualizado." });

    } catch (error) {
        console.error("Error guardando el archivo:", error);
        // Limpiar archivo temporal si aún existe
        if (archivoCargado && archivoCargado.path && fs.existsSync(archivoCargado.path)) {
            try {
                fs.unlinkSync(archivoCargado.path);
            } catch (unlinkErr) {
                console.error("Error eliminando archivo temporal después de fallo:", unlinkErr);
            }
        }
        res.status(500).json({ error: "Error interno al guardar el archivo." });
    }
}); */


// Función interna para generar catálogo (copiada de generate_catalog.js para usarla aquí)
// Asegurarse de que BASE_PATH y CATALOG_FILE_PATH sean accesibles
function generateCatalogInternal() {
     const categorias = {};
     const husos = ["H18", "H19", "H20"];
     const items = fs.readdirSync(BASE_PATH);
     items.forEach(item => {
         if (item === 'catalog.json') return;
         const itemPath = path.join(BASE_PATH, item);
         if (fs.statSync(itemPath).isDirectory()) {
             const categoria = item;
             categorias[categoria] = { vector: [], raster: [], tiles: [] };
             const vectorPath = path.join(itemPath, "vector");
             if (fs.existsSync(vectorPath) && fs.statSync(vectorPath).isDirectory()) {
                 fs.readdirSync(vectorPath).forEach(file => {
                     if (file.endsWith(".geojson") && !file.endsWith(".metadata.txt")) {
                          const filePath = path.join(vectorPath, file);
                          if (fs.statSync(filePath).isFile()) {
                            const esIndice = husos.some(huso => file.includes(`Indice MP ${huso}`));
                            categorias[categoria].vector.push({
                                nombre: file.replace(".geojson", ""),
                                ruta: `/data/${categoria}/vector/${file}`,
                                tipo: esIndice ? "indice" : "vector"
                            });
                          }
                     }
                 });
             }
              // Añadir lógica raster y tiles si la copiaste en generate_catalog.js
             const tilesPath = path.join(itemPath, "tiles");
             if (fs.existsSync(tilesPath) && fs.statSync(tilesPath).isDirectory()) {
                 fs.readdirSync(tilesPath).forEach(tileDir => {
                      const tileDirPath = path.join(tilesPath, tileDir);
                      if (fs.statSync(tileDirPath).isDirectory()) {
                           categorias[categoria].tiles.push({ nombre: tileDir, rutaBaseTiles: `/data/${categoria}/tiles/${tileDir}` });
                      }
                 });
             }

             if (categorias[categoria].vector.length === 0 && categorias[categoria].raster.length === 0 && categorias[categoria].tiles.length === 0) {
                 delete categorias[categoria];
             }
         }
     });
     fs.writeFileSync(CATALOG_FILE_PATH, JSON.stringify(categorias, null, 2));
}


// Iniciar el servidor
const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
    console.log("Servidor backend corriendo en http://localhost:3005");
     // Opcional: Generar catálogo al iniciar si no existe
     if (!fs.existsSync(CATALOG_FILE_PATH)) {
         console.log("Catálogo no encontrado al iniciar, generando...");
         try {
             generateCatalogInternal();
         } catch (initGenError) {
             console.error("Error generando catálogo inicial:", initGenError);
         }
     }
});