# Interactive Geoportal: A full-stack WebGIS application for visualizing and analyzing geospatial data, built with Leaflet.js and Node.js.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

![Project Screenshot or GIF](./images/Demo-preview.jpeg)  
![Project Screenshot or GIF](./images/Demo-preview1.jpeg)  
---

### **Live Demo**

:rocket: **[Check out the live version here!](https://webgis-demo.netlify.app/)** :rocket:

---

### **Table of Contents**

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Setup and Installation](#setup-and-installation)
- [Contact](#contact)

---

## **Overview**

This demo is a demonstration of a full-stack development and geospatial data handling. The goal was to build a highly performant and user-friendly geoportal capable of visualizing large datasets without compromising speed or interactivity. It showcases a modern tech stack and clean architectural patterns to solve common challenges in WebGIS applications.

---

## **Key Features**

*   **Interactive Map Interface:** Built with Leaflet.js for a smooth and intuitive user experience.
*   **Tiles Rendering:** High-speed raster files rendering using Tiles technology on map index grid.
*   **High-Performance Data Loading:** Optimized backend API (Node.js/Express) serves thousands of GeoJSON features dynamically.
*   **Client-Side Geospatial Analysis:** On-the-fly spatial queries and analysis using Turf.js (e.g., intersection, buffering).
*   **Custom Data Visualization:** Dynamic styling of vector layers based on data attributes.
*   **Data Export:** Functionality to export selected data in standard formats like KML and GeoJSON.

---

## **Technology Stack**

A breakdown of the technologies used in this project:

| Category          | Technology                                       |
| ----------------- | ------------------------------------------------ |
| **Frontend**      | `HTML5`, `CSS3`, `JavaScript (ES6+)`, `Leaflet.js`, `Turf.js` |
| **Backend**       | `Node.js`, `Express.js`                          |
| **Geospatial Tools** | `GDAL`, `QGIS` (for data preparation)          |

---

## **Setup and Installation**

To run this project locally, follow these steps:

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/gustavor29/WebGISdemo.git
    cd WebGISdemo
    ```

2.  **Install backend dependencies:**
    ```bash
    cd backend  # or wherever your package.json is
    npm install
    ```

3.  **Start the backend server:**
    ```bash
    npm start
    ```

4. **Configuring Apache as a Reverse Proxy**

This application uses Apache as the web server and Node.js as the backend API.  
To allow Apache to forward `/api/` requests to the Node.js service, enable the required Apache proxy modules:
    ```bash
	a2enmod proxy
	a2enmod proxy_http
	a2enmod rewrite
    ```
	`a2enmod proxy
	`a2enmod proxy_http
	`a2enmod rewrite
	
If you are using XAMPP, these modules are usually already enabled.

Create or edit your Apache VirtualHost configuration:
	```bash
	<VirtualHost *:80>
		ServerName localhost

		# Root folder that will serve the WebGIS frontend
		DocumentRoot "/your-project-path/"

		<Directory "/your-project-path/">
			Options Indexes FollowSymLinks
			AllowOverride All
			Require all granted
		</Directory>

		ProxyRequests Off
		ProxyPreserveHost On

		# Forward all /api/ requests to Node.js running on port 3005
		ProxyPass /api/ http://localhost:3005/api/
		ProxyPassReverse /api/ http://localhost:3005/api/
	</VirtualHost>
	```
Replace:
```bash"/your-project-path/"``` with the folder where the application frontend is installed.

```bash3005``` with the port number on which your Node.js backend is running.

### Notes

- By default, all web requests will be served from DocumentRoot.

- You may use symbolic links or Apache aliases to serve files from other locations if needed.

- After saving the configuration, restart Apache:
	```bash
	# Linux
	sudo systemctl restart apache2

	# Windows / XAMPP
	Restart Apache from the control panel.
	```

4.  **Open the frontend:**
    Open the `index.html` file in your browser, or if you have a frontend server, run its start command.

---

## **Contact**

Gustavo Rodríguez – [g.salomon.rod@gmail.com](mailto:g.salomon.rod@gmail.com)

LinkedIn: [https://www.linkedin.com/in/gustavo-salomon-rodriguez/](https://www.linkedin.com/in/gustavo-salomon-rodriguez/)

Project Link: [https://github.com/gustavor29/WebGISdemo](https://github.com/gustavor29/WebGISdemo)