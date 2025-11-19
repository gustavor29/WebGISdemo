A full-stack WebGIS application for visualizing and analyzing geological data, built with Leaflet.js, Node.js. 

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT) 
![Project Screenshot or GIF](./images/Demo-preview.gif) <!-- Create a nice screenshot or a short GIF of your app in action! --> 

--- 
### **Live Demo** 

:rocket: **[Check out the live version here!](https://your-live-demo-url.com)** :rocket: 

--- 
### **Table of Contents** 
- [Overview](#overview) 
- [Key Features](#key-features) 
- [Technology Stack](#technology-stack) 
- [Setup and Installation](#setup-and-installation) 
- [Contact](#contact) 

--- 

### **Overview** 
This project is a demonstration of a full-stack development and geospatial data handling. The goal was to build a highly performant and user-friendly geoportal capable of visualizing large datasets (e.g., over 14,000 polygons) without compromising speed or interactivity. It showcases a modern tech stack and clean architectural patterns to solve common challenges in WebGIS applications.

 --- 

### **Key Features** 
* **Interactive Map Interface:** Built with Leaflet.js for a smooth and intuitive user experience. 
* **High-Performance Data Loading:** Optimized backend API (Node.js/Express) serves dozens of GeoJSON / Shapefiles features dynamically. 
* **Client-Side Geospatial Analysis:** On-the-fly spatial queries and analysis using Turf.js (e.g., intersection, buffering). 
* **Custom Data Visualization:** Dynamic styling of vector layers based on data attributes. 
* **Data Export:** Functionality to export selected data in standard formats like KML and GeoJSON. 

--- 

### **Technology Stack** 
A breakdown of the technologies used in this project: 

| Category 				| Technology 													| 
| --------------------- | ------------------------------------------------------------- | 
| **Frontend** 			| `HTML5`, `CSS3`, `JavaScript (ES6+)`, `Leaflet.js`, `Turf.js` | 
| **Backend**  			| `Node.js`, `Express.js` 									   	|
| **Geospatial Tools** 	| `GDAL`, `QGIS` (for data preparation) 	   			   		| 


--- 

### **Setup and Installation** 
To run this project locally, follow these steps: 
1. **Clone the repository:** 
	```bash 
	git clone https://github.com/your-username/your-repo-name.git 
	cd your-repo-name 
	``` 
2. **Install backend dependencies:** 
	```bash 
	cd backend # or wherever your package.json is npm install 
	``` 

3. **Start the backend server:** 
	```bash 
	npm start 
	``` 
4. **Open the frontend:** 
Open the `index.html` file in your browser, or if you have a frontend server, run its start command. 

--- 

### **Contact** 
Gustavo Rodriguez – [g.salomon.rod@gmail.com](mailto:g.salomon.rod@gmail.com) 
LinkedIn: [https://www.linkedin.com/in/gustavo-salomon-rodriguez/](https://www.linkedin.com/in/gustavo-salomon-rodriguez/) 
Project Link: [https://github.com/your-username/your-repo-name](https://github.com/your-username/your-repo-name)
