// Helper to get Claude key from chrome.storage
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["CLAUDE_KEY"], (result) => {
      resolve(result.CLAUDE_KEY || null);
    });
  });
}

chrome.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg.type === "explainRequest") {
    const apiKey = await getApiKey();
    console.log("🟢 Background got explainRequest:", msg.text);

    // If selection empty
    if (!msg.text || msg.text.length < 2) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: "explanation",
        text: "⚠️ Please select some text before clicking Explain."
      });
      return;
    }

    // Fallback for missing API key
    if (!apiKey) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: "explanation",
        text: "⚠️ Demo mode: No API key loaded. Here's a simple explanation instead!"
      });
      return;
    }

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey
        },
        body: JSON.stringify({
          model: "claude-3-sonnet-20240229",
          max_tokens: 256,
          messages: [
            { role: "user", content: `Explain this clearly and simply: ${msg.text}` }
          ]
        })
      });

      const data = await response.json();
      console.log("Claude response:", data);

      let explanation = "⚠️ No explanation returned.";
      if (data?.content && Array.isArray(data.content) && data.content[0]?.text) {
        explanation = data.content[0].text;
      } else if (data?.error) {
        explanation = `⚠️ API Error: ${data.error.message || "Unknown error"}`;
      }

      chrome.tabs.sendMessage(sender.tab.id, {
        type: "explanation",
        text: explanation
      });

    } catch (e) {
      console.error("Claude API error:", e);
      chrome.tabs.sendMessage(sender.tab.id, {
        type: "explanation",
        text: `❌ Error reaching Claude API:\n${e.message || e.toString()}`
      });
    }
  }
});
