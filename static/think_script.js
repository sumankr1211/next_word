// CONFIGURATION
const API_URL = 'http://localhost:3000/api/generate-sentence'; // Replace with your actual backend URL
const USE_MOCK_BACKEND = false; // Set to 'false' when your real backend is ready

// DOM Elements
const form = document.getElementById('wordForm');
const wordInput = document.getElementById('wordInput');
const submitBtn = document.getElementById('submitBtn');
const loadingDiv = document.getElementById('loading');
const resultContainer = document.getElementById('resultContainer');
const sentenceOutput = document.getElementById('sentenceOutput');
const errorContainer = document.getElementById('errorContainer');

form.addEventListener('submit', async (event) => {
    event.preventDefault(); // Prevent page reload

    const word = wordInput.value.trim();
    
    if (!word) return;

    // Reset UI states
    resetUI();
    setLoading(true);

    try {
        let data;

        if (USE_MOCK_BACKEND) {
            // Simulates a 1-second network delay and backend response
            data = await mockBackendCall(word);
        } else {
            // Real backend API call
            const response = await fetch('/predict_sentence', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ word: word })
            });

            if (!response.ok) {
                throw new Error(`Server responded with status: ${response.status}`);
            }

            data = await response.json();
        }

        // Display the sentence returned by the backend
        if (data && data.sentence) {
            sentenceOutput.textContent = data.sentence;
            resultContainer.classList.remove('hidden');
        } else {
            throw new Error('Invalid response format from backend.');
        }

    } catch (error) {
        errorContainer.textContent = `Error: ${error.message}`;
        errorContainer.classList.remove('hidden');
    } finally {
        setLoading(false);
    }
});

// Helper functions
function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    if (isLoading) {
        loadingDiv.classList.remove('hidden');
    } else {
        loadingDiv.classList.add('hidden');
    }
}

function resetUI() {
    resultContainer.classList.add('hidden');
    errorContainer.classList.add('hidden');
}

// Simulated backend for testing without a server
function mockBackendCall(word) {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                sentence: `Here is a dynamically generated sentence featuring the word "${word}".`
            });
        }, 800);
    });
}