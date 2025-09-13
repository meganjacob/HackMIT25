// Avatar setup
if (!document.getElementById("claude-avatar")) {
  const avatar = document.createElement("div");
  avatar.id = "claude-avatar";
  avatar.innerHTML = `
    <div class="avatar-bubble">
      <div id="avatar-emoji" class="avatar-img">🤖</div>
      <div id="claude-text" class="avatar-text">
        Highlight text and click the explain button →
      </div>
    </div>
  `;
  document.body.appendChild(avatar);
}

// Floating explain button
let explainBtn = document.getElementById("explain-btn");
if (!explainBtn) {
  explainBtn = document.createElement("div");
  explainBtn.id = "explain-btn";
  explainBtn.innerHTML = "Explain 💡";
  explainBtn.style.position = "absolute";
  explainBtn.style.display = "none";
  document.body.appendChild(explainBtn);
}

// Store the last highlighted text - this persists even when selection is cleared
let lastHighlightedText = "";

// Track ANY text selection changes - store every highlight
document.addEventListener("selectionchange", () => {
  const selection = window.getSelection().toString().trim();
  
  // Store any non-empty selection as the "last highlighted"
  if (selection.length > 0) {
    lastHighlightedText = selection;
    console.log("New text stored:", lastHighlightedText);
  }
});

// Show/hide button on mouseup
document.addEventListener("mouseup", () => {
  const currentSelection = window.getSelection().toString().trim();

  if (currentSelection.length > 0) {
    const range = window.getSelection().getRangeAt(0);
    const rect = range.getBoundingClientRect();

    explainBtn.style.top = `${window.scrollY + rect.bottom + 5}px`;
    explainBtn.style.left = `${window.scrollX + rect.right + 5}px`;
    explainBtn.style.display = "block";
  } else {
    explainBtn.style.display = "none";
  }
});

// Handle clicking the explain button
explainBtn.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  explainBtn.style.display = "none";

  const textBox = document.getElementById("claude-text");
  const emojiBox = document.getElementById("avatar-emoji");

  console.log("Button clicked, using last highlighted text:", lastHighlightedText);

  // Use the last highlighted text, regardless of current selection state
  if (!lastHighlightedText || lastHighlightedText.length < 2) {
    textBox.textContent = "⚠️ Please highlight some text first!";
    return;
  }

  // Show loading status
  textBox.textContent = "Thinking… 🤔";
  emojiBox.textContent = "🤖💭";

  // Send the LAST highlighted text to background
  chrome.runtime.sendMessage({ type: "explainRequest", text: lastHighlightedText });
  
  // Clear the visual selection after sending the request
  window.getSelection().removeAllRanges();
});

// Alternative: Also capture on mouseup as backup (in case selectionchange doesn't fire)
document.addEventListener("mouseup", () => {
  const selection = window.getSelection().toString().trim();
  if (selection.length > 0) {
    lastHighlightedText = selection;
    console.log("Backup storage on mouseup:", lastHighlightedText);
  }
});

// Listen for responses (explanation or error)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "explanation") {
    const textBox = document.getElementById("claude-text");
    const emojiBox = document.getElementById("avatar-emoji");

    // Display returned text or error
    textBox.textContent = msg.text || "⚠️ No response received";
    emojiBox.textContent = "🤖";

    // Speak if not an error
    if (msg.text && !msg.text.startsWith("⚠️") && !msg.text.startsWith("❌")) {
      const utterance = new SpeechSynthesisUtterance(msg.text);
      utterance.rate = 1.0;
      speechSynthesis.speak(utterance);
    }
  }
});