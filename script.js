// set to true to find coords: shows every box n logs where u click (F12 console)
const DEBUG = false;

// the 5 spots. use DEBUG if a box needs moving
// the last one is my assigned location
const locations = [
    { name: "the Bookstore",   north: 34.2378, south: 34.2370, east: -118.5276, west: -118.5288 },
    { name: "Bayramian Hall",  north: 34.2408, south: 34.2398, east: -118.5301, west: -118.5315 },
    { name: "Jacaranda Hall",  north: 34.2422, south: 34.2410, east: -118.5277, west: -118.5294 },
    { name: "Manzanita Hall",  north: 34.23785, south: 34.23690, east: -118.52980, west: -118.53080 },
    // my assigned spot (F4)
    { name: "the Oasis Wellness Center", north: 34.2398, south: 34.2392, east: -118.5255, west: -118.5262 }
];

let map;
let current = 0;       // which question we on
let score = 0;
let startTime = null;  // timer starts on the first guess click
let timerId = null;
let boxes = [];        // saved so we can erase em on restart

// google calls this once its loaded
function initMap() {
    map = new google.maps.Map(document.getElementById("map"), {
        center: { lat: 34.2395, lng: -118.5286 },
        zoom: 17,
        // no panning or zooming at all
        gestureHandling: "none",
        keyboardShortcuts: false,
        disableDefaultUI: true,
        disableDoubleClickZoom: true,
        clickableIcons: false,
        // hide labels or its way too easy lol
        styles: DEBUG ? [] : [{ elementType: "labels", stylers: [{ visibility: "off" }] }]
    });

    map.addListener("dblclick", checkAnswer);

    if (DEBUG) {
        locations.forEach(function (spot) { drawBox(spot, "blue"); });
        map.addListener("click", function (e) {
            console.log(e.latLng.lat().toFixed(5), e.latLng.lng().toFixed(5));
        });
    }

    $("#restart").on("click", startGame);
    startGame();
}

// reset everything
function startGame() {
    clearInterval(timerId);
    current = 0;
    score = 0;
    startTime = null;

    if (!DEBUG) {
        boxes.forEach(function (box) { box.setMap(null); });
        boxes = [];
    }

    $("#log").empty();
    $("#final").text("");
    $("#restart").hide();
    $("#timer").text("0.0");
    showBest();
    askQuestion();
}

function askQuestion() {
    $("<li>").addClass("question")
        .text("Where is " + locations[current].name + "?")
        .appendTo("#log");
}

// runs every double click
function checkAnswer(e) {
    if (current >= locations.length) return; // game already over

    if (startTime === null) {
        startTime = Date.now();
        timerId = setInterval(function () {
            $("#timer").text(elapsed());
        }, 100);
    }

    const spot = locations[current];
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    // is the click inside the box?
    const correct = lat <= spot.north && lat >= spot.south &&
                    lng <= spot.east && lng >= spot.west;

    if (correct) {
        score++;
    } else {
        // remove then re-add so the shake plays again
        $("#map").removeClass("shake");
        void $("#map")[0].offsetWidth;
        $("#map").addClass("shake");
    }

    drawBox(spot, correct ? "green" : "red");

    $("<li>").addClass(correct ? "right" : "wrong")
        .text(correct ? "Your answer is correct!!" : "Sorry wrong location.")
        .appendTo("#log");

    current++;

    if (current < locations.length) {
        askQuestion();
    } else {
        endGame();
    }
}

function drawBox(spot, color) {
    boxes.push(new google.maps.Rectangle({
        map: map,
        bounds: { north: spot.north, south: spot.south, east: spot.east, west: spot.west },
        strokeColor: color,
        fillColor: color,
        fillOpacity: 0.35,
        clickable: false  // otherwise it eats the double click
    }));
}

function elapsed() {
    return ((Date.now() - startTime) / 1000).toFixed(1);
}

function endGame() {
    clearInterval(timerId);
    const time = Number(elapsed());
    $("#timer").text(time.toFixed(1));
    $("#final").text(score + " Correct, " + (locations.length - score) + " Incorrect");
    saveBest(score, time);
    $("#restart").show();
}

// high score = most right, faster time breaks ties
function getBest() {
    return JSON.parse(localStorage.getItem("mapQuizBest"));
}

function saveBest(newScore, newTime) {
    const best = getBest();
    if (!best || newScore > best.score || (newScore === best.score && newTime < best.time)) {
        localStorage.setItem("mapQuizBest", JSON.stringify({ score: newScore, time: newTime }));
    }
    showBest();
}

function showBest() {
    const best = getBest();
    $("#best").text(best ? best.score + "/5 in " + best.time + "s" : "none yet");
}
