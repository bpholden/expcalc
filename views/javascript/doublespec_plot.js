function decide(exp) {
    hidify(["#expmeterdiv","#i2ctsdiv"]);
    if (exp != null) {
	showify(["#expmeterdiv","#i2ctsdiv"]);
    }
}

// the plots now on the page, so they can be removed before drawing new ones
var plots = [];

// wavelength range shaded for each dichroic, and the wavelength where obscalc
// switches from the blue side of the spectrograph to the red side
var dichroics = {
    d46:  { from: 4500, to: 4700, crossover: 4600 },
    d55:  { from: 5400, to: 5500, crossover: 5500 },
    D560: { from: 5550, to: 5650, crossover: 5600 }
};

// one curve, or separate blue and red sides if there is a dichroic.
// names: what to call the whole curve, the blue side and the red side
function sideCurves(resp, data, names) {
    var red = 'rgba(223, 83, 83, .9)';
    var band = dichroics[resp.dich];
    if (!band) {
	return [{ name: names[0], color: red, data: data }];
    }
    // uPlot leaves out null points
    return [
	{ name: names[1], color: 'rgba(50, 90, 210, .9)',
	  data: data.map(function (v, i) { return resp.wave[i] < band.crossover ? v : null; }) },
	{ name: names[2], color: red,
	  data: data.map(function (v, i) { return resp.wave[i] < band.crossover ? null : v; }) }
    ];
}

function drawDichroic(u, dich) {
    var band = dichroics[dich];
    if (!band || !u.data[0].length) {
	return;
    }
    // clip to the plotting area, as the band may be partly or fully zoomed out
    var left = Math.max(u.valToPos(band.from, "x", true), u.bbox.left);
    var right = Math.min(u.valToPos(band.to, "x", true), u.bbox.left + u.bbox.width);
    if (right > left) {
	u.ctx.fillStyle = '#DDDDDD';
	u.ctx.fillRect(left, u.bbox.top, right - left, u.bbox.height);
    }
}

// shows the value of the curve nearest the mouse
function moveTooltip(u, tip, unit) {
    var idx = u.cursor.idx;
    var nearest = null;
    var distance = Infinity;
    if (idx != null && u.cursor.left >= 0) {
	for (var i = 1; i < u.series.length; i++) {
	    var value = u.data[i][idx];
	    var d = Math.abs(u.valToPos(value, "y") - u.cursor.top);
	    if (u.series[i].show && value != null && d < distance) {
		nearest = i;
		distance = d;
	    }
	}
    }
    if (nearest == null) {
	tip.style.display = "none";
	return;
    }
    // say which curve it is when there is more than one
    var name = u.series.length > 2 ? u.series[nearest].label + ': ' : '';
    tip.textContent = name + u.data[0][idx] + ' Ang, ' + u.data[nearest][idx].toFixed(1) + ' ' + unit;
    tip.style.display = "block";
    // stay inside the plot by switching to the left of the mouse in the right half
    var left = u.cursor.left + 12;
    if (u.cursor.left > u.over.clientWidth / 2) {
	left = u.cursor.left - tip.offsetWidth - 12;
    }
    tip.style.left = left + "px";
    tip.style.top = Math.max(u.cursor.top - tip.offsetHeight - 8, 0) + "px";
}

// draws curves against wavelength in the element with the given id.
// opts: title, ylabel, unit (for the tooltip), zoomY (drag zooms both axes, not just
// wavelength), dich, and curves, a list of { name, color, data }
function drawPlot(id, wave, opts) {
    var tip = document.createElement("div");
    tip.className = "plot_tooltip";
    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn btn-mini plot_reset";
    reset.textContent = "Reset zoom";

    var axis = { stroke: '#666', grid: { stroke: '#C0C0C0', width: 1 }, ticks: { stroke: '#C0C0C0', width: 1 } };
    var series = [{}];
    var data = [wave];
    opts.curves.forEach(function (c) {
	series.push({ label: c.name, stroke: c.color, width: 2, points: { show: false } });
	data.push(c.data);
    });

    var u = new uPlot({
	title: opts.title,
	width: 1000,
	height: 400,
	scales: { x: { time: false } },
	axes: [
	    Object.assign({ label: 'Wavelength (Angstrom)' }, axis),
	    Object.assign({ label: opts.ylabel, size: 70 }, axis)
	],
	legend: { live: false },
	cursor: { y: false, drag: { x: true, y: opts.zoomY, uni: 50 } },
	series: series,
	hooks: {
	    drawClear: [function (u) { drawDichroic(u, opts.dich); }],
	    setCursor: [function (u) { moveTooltip(u, tip, opts.unit); }],
	    // fires with an empty selection once a drag has been applied
	    setSelect: [function (u) {
		if (u.select.width > 0 || u.select.height > 0) {
		    reset.style.display = "block";
		}
	    }]
	}
    }, data, document.getElementById(id));

    u.over.appendChild(tip);
    u.root.querySelector(".u-wrap").appendChild(reset);
    reset.addEventListener("click", function () {
	u.setData(u.data);
	reset.style.display = "none";
    });
    // uPlot itself resets the zoom on a double click
    u.over.addEventListener("dblclick", function () {
	reset.style.display = "none";
    });
    plots.push(u);
}

function find_max(array) {

    var maxval = array[0][1];
    for (var i = 0; i < array.length; i++) {
	//	console.log(array[i][1]);
	if (array[i][1] > maxval) {
	    maxval = array[i][1];
	}
    }
    return (maxval);
}

// both of these skip any id that is not on the page
function showify(inarr) {
    document.querySelectorAll(inarr.join(",")).forEach(function (el) {
	el.style.display = "";
    });
}
function hidify(inarr) {
    document.querySelectorAll(inarr.join(",")).forEach(function (el) {
	el.style.display = "none";
    });
}


// serializes the form the same way jquery.form's formSerialize() did:
// FormData collects exactly the "successful controls" (named, enabled,
// checked) and URLSearchParams encodes them as name1=value1&name2=value2
function serialize(form) {
    return new URLSearchParams(new FormData(form));
}

function showRequest(queryString) {
    //       $(".btn").button({disabled: true})
    //      alert("started here!");
    console.log('About to submit: \n\n' + queryString); 
    hidify(["#cts","#s2n","#s2nbtn","#ctsbtn","#ctstabbtn","#ctstabdiv","#ctsoverview","#expmeterdiv","#i2ctsdiv"]);
    // busy.css hides this by default, so showify() is not enough
    document.getElementById("bysy_indicator").style.display = "block";
    
    return true; 
};



// a whole lot of work happens in this function
function showResponse(resp)  {
	
    var bigdw = 2000;
    var smalldw = 1000;
    hidify(["#bysy_indicator"]);
    if (resp.errormsg) {
        alert(resp.errormsg)
    } else {
        if (resp.msg) {
	    alert(resp.msg)
        }
	if (resp.exp != null) {
	    var t = parseFloat(resp.exp);
	    if ( t <= 0) {
		resp.exp = null;
	    } else {
		// DataTable wants an array of rows, each row an array of cells.
		// obscalc returns these two as plain numbers (the IDL wrapper
		// returned a list), so wrap twice, not once.
		resp.exp = [[resp.exp]];
		resp.i2counts = [[resp.i2counts]];
	    }
	}
	console.log(resp);
	plots.forEach(function (u) { u.destroy(); });
	plots = [];
	// the s2n chart is built first
	drawPlot("s2n", resp.wave, {
	    title: 'Signal to Noise per Pixel',
	    ylabel: 'S/N per Pixel',
	    unit: 'S/N',
	    zoomY: false,
	    dich: resp.dich,
	    curves: sideCurves(resp, resp.js2n, ['s2n', 'Blue side', 'Red side'])
	});
	// now we build the cts chart
	drawPlot("cts", resp.wave, {
	    title: 'Electrons per Pixel',
	    ylabel: 'Electrons per Pixel',
	    unit: 'Cts',
	    zoomY: true,
	    dich: resp.dich,
	    curves: [
		{ name: 'Sky', color: '#000000', data: resp.jsky },
		{ name: 'Read Noise', color: 'rgba(152, 152, 152, .9)', data: resp.jnoise }
	    ].concat(sideCurves(resp, resp.jobj, ['Obj', 'Obj (blue side)', 'Obj (red side)']))
	});

	// finally, we write up the table containing the counts
	// first we build a table by setting innerHTML
	
    	document.getElementById("ctstabdiv").innerHTML = '<table cellpadding="0" cellspacing="0" border="0" class="table table-striped table-bordered" style="width: auto" id="ctstab"></table>';
	// now we pass that table to DataTable along with the column definitions and a javascript array 
	// this array is all of the counts (as opposed to the plotted arrays in the cts chart,
	// which breaks the counts up by source, e.g., obj, sky, or detector noise)
	//
	// this single array gets dumped into the table.

	new DataTable("#ctstab", {
	    "columns" : [
		{ "title": "Wavelength (Angstroms)" },
		{ "title": "Obj (Cts)" },
		{ "title": "Sky (Cts)" },
		{ "title": "RN (Cts)" },
		{ "title": "S/N" },
	    ],
	    "data" : resp.cts,
	    "paging" : false,
	    "searching" : false,
	    "autoWidth" : false,
	    // without this, a third click on a heading turns sorting off
	    "columnDefs" : [{ "targets": "_all", "orderSequence": ["asc", "desc"] }],
	});
	    
        hidify(["#ctstabdiv"]); // Once more, but with feeling
	document.getElementById("expmeterdiv").innerHTML = '<table cellpadding="0" cellspacing="0" border="0" class="table table-striped table-bordered" id="expmeter"></table>';
	document.getElementById("i2ctsdiv").innerHTML = '<table cellpadding="0" cellspacing="0" border="0" class="table table-striped table-bordered" id="i2cts"></table>';
	decide(resp.exp);
	new DataTable("#expmeter", {
	    "columns" : [
		{ "title": "Exposure Meter" },
	    ],
	    "data" : resp.exp,
	    "paging" : false,
	    "searching" : false,
	    "info" : false,
	    "ordering" : false,
	    "lengthChange" : false,
	    "autoWidth" : false,
	    
	});
	new DataTable("#i2cts", {
	    "columns" : [
		{ "title": "Median I2 Cnts per pix" },
	    ],
	    "data" : resp.i2counts,
	    "paging" : false,
	    "searching" : false,
	    "info" : false,
	    "ordering" : false,
	    "lengthChange" : false,
	    "autoWidth" : false,
	    
	});
	showify(["#ctsbtn","#s2n","#ctstabbtn"])
    };
};

document.addEventListener("DOMContentLoaded", function () {

    hidify(["#bysy_indicator"]);

    var form = document.getElementById("gen_s2n");

    // submit the form over fetch() instead of jquery.form's ajaxForm().
    // the URLSearchParams body makes fetch send application/x-www-form-urlencoded,
    // which is the same encoding bottle's request.params already reads.
    form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (showRequest(serialize(form).toString()) === false) {
            return;
        }
        fetch(form.action, { method: "POST", body: serialize(form) })
            .then(function (r) {
                if (!r.ok) {
                    throw new Error("server returned HTTP " + r.status);
                }
                return r.json();
            })
            .then(showResponse)
            .catch(function (err) {
                hidify(["#bysy_indicator"]);
                alert("Calculation failed: " + err.message);
            });
    });

    hidify(["#ctsbtn","#ctstabbtn","#s2nbtn","#cvsbtn","#expmeterdiv"]);

    document.getElementById("ctsbtn").addEventListener("click", function () {
	hidify(["#ctstabdiv","#ctsbtn","#s2n","#s2noverview","#cvsbtn"]);
	showify(["#cts","#ctsoverview","#s2nbtn","#ctstabbtn"]);
    });
    
    document.getElementById("s2nbtn").addEventListener("click", function () {
	hidify(["#cts","#s2nbtn","#ctsoverview","#ctstabdiv","#cvsbtn"]);
	showify(["#ctstabbtn","#ctsbtn","#s2n","#s2noverview"]);
    });

    document.getElementById("ctstabbtn").addEventListener("click", function () {
	hidify(["#cts","#s2n","#ctsoverview","#ctstabbtn","#s2noverview"]);
	showify(["#ctstabdiv","#ctsbtn","#s2nbtn","#cvsbtn"]);
    });

    document.getElementById("tabdownloadbtn").addEventListener("click", function () {
	var queryString = serialize(form).toString();
	document.getElementById("divtabdownload").innerHTML = '<iframe id="tabdownload" src="" style="display:none; visibility:hidden;"></iframe>';
	var turl = "tab_s2n";
	turl += "?" + queryString;
	console.log(turl);
	document.getElementById("tabdownload").src = turl;
    });

    document.getElementById("gen_s2n").addEventListener("change", function () {
	hidify(["#ctsbtn","#ctstabbtn","#s2nbtn","#cvsbtn"]);	
	hidify(["#ctstabdiv","#cts","#s2n","#expmeterdiv","#i2ctsdiv"]);
    });
    
    var help = document.getElementById("dialog");
    document.getElementById("helpbtn").addEventListener("click", function () {
	help.showModal();
    });
    help.querySelector(".close").addEventListener("click", function () {
	help.close();
    });
    // The shaded backdrop counts as part of the dialog element. Use mousedown,
    // as selecting text and letting go outside the box also sends it a click.
    help.addEventListener("mousedown", function (ev) {
	if (ev.target === help) {
	    help.close();
	}
    });

});
