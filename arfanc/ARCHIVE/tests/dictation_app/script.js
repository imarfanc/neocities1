document.addEventListener("DOMContentLoaded", function() {
    const noteInput = document.getElementById("note-input");
    const dictateButton = document.getElementById("dictate-button");
    const copyButton = document.getElementById("copy-button");
    const clearButton = document.getElementById("clear-button");
    const fontButton = document.getElementById("font-button");
    const fontMenu = document.getElementById("font-menu");
    const toggleDarkMode = document.getElementById("toggle-dark-mode");
    let recognition;

    if ("webkitSpeechRecognition" in window) {
        recognition = new webkitSpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onresult = function(event) {
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    noteInput.value += event.results[i][0].transcript + "\n";
                }
            }
        };

        recognition.onerror = function(event) {
            console.error("Speech recognition error detected: " + event.error);
        };
    } else {
        alert("Speech recognition is not supported in this browser.");
    }

    dictateButton.addEventListener("click", function() {
        if (recognition) {
            recognition.start();
        }
    });

    copyButton.addEventListener("click", function() {
        noteInput.select();
        document.execCommand("copy");
        alert("Note copied to clipboard!");
    });

    clearButton.addEventListener("click", function() {
        noteInput.value = "";
    });

    fontButton.addEventListener("click", function() {
        fontMenu.hidden = !fontMenu.hidden;
    });

    fontMenu.addEventListener("click", function(event) {
        if (event.target.tagName === "BUTTON") {
            noteInput.style.fontFamily = event.target.getAttribute("data-font");
            fontMenu.hidden = true;
        }
    });

    toggleDarkMode.addEventListener("click", function() {
        document.body.classList.toggle("dark-mode");
    });
});