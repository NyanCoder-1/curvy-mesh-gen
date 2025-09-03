'use strict';

function setLoader(elFile, elLoadTo) {
	function loadImage(dataUrl) {
		const img = new Image();
		img.onload = function() {
			// Create an SVG image element
			const svgNS = "http://www.w3.org/2000/svg";
			const svgImage = document.createElementNS(svgNS, "image");

			// Set the href attribute to the data URL
			svgImage.setAttributeNS(null, "href", img.src);

			// Set the dimensions
			// tall:
			let width = 2;
			let height = 2;
			if (img.height > img.width) {
				width = 2.0 / img.height * img.width;
			}
			// square or wide:
			else {
				height = 2.0 / img.width * img.height;
			}
			svgImage.setAttribute("x", -0.5 * width);
			svgImage.setAttribute("y", -0.5 * height);
			svgImage.setAttribute("width", width);
			svgImage.setAttribute("height", height);

			// Clear bg
			while (elLoadTo.firstChild)
				elLoadTo.removeChild(elLoadTo.firstChild);

			// Append the SVG image element to the SVG container
			elLoadTo.appendChild(svgImage);
		};
		img.src = dataUrl;
	}
	function loadSvg(text) {
		// Parse and copy contents into bg <svg>
		try {
			const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
			const s = doc.querySelector('svg');
			if (!s)
				throw new Error('No <svg> found');

			// Clear bg
			while (elLoadTo.firstChild)
				elLoadTo.removeChild(elLoadTo.firstChild);

			const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			const viewBox = s.getAttribute("viewBox");
			svg.setAttribute("viewBox", viewBox);
			svg.setAttribute("x", -1);
			svg.setAttribute("y", -1);
			svg.setAttribute("width", 2);
			svg.setAttribute("height", 2);
			// Import children
			const nodes = s.childNodes;
			for (const n of nodes) {
				const imp = document.importNode(n, true);
				svg.appendChild(imp);
			}
			elLoadTo.appendChild(svg);
		}
		catch ({name, message}) {
			console.error('Error parsing SVG: ' + message);
		}
	}

	elFile.addEventListener('change', (ev)=>{
		const f = ev.target.files && ev.target.files[0];
		if(!f) return;
		const r = new FileReader();
		if (f.type === "image/svg+xml") {
			r.onload = ()=>{ loadSvg(r.result); };
			r.readAsText(f);
		}
		else {
			r.onload = ()=>{ loadImage(r.result); };
			r.readAsDataURL(f);
		}
	});
}
