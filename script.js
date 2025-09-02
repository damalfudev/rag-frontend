// API Configuration - Use same CloudFront domain with /api prefix (NO CORS!)
const API_BASE_URL = window.location.origin + '/api';

// Global State
let queriesCount = 0;
let uploadsCount = 0;

// DOM Elements
const chatMessages = document.getElementById('chat-messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const loadingOverlay = document.getElementById('loading-overlay');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const systemStatus = document.getElementById('system-status');
const queriesCountEl = document.getElementById('queries-count');
const uploadsCountEl = document.getElementById('uploads-count');

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    checkSystemHealth();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    userInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    userInput.addEventListener('input', function() {
        sendBtn.style.opacity = this.value.trim() ? '1' : '0.5';
    });
}

// Check System Health
async function checkSystemHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health/`);
        const data = await response.json();
        
        if (data.status === 'healthy') {
            updateStatus('online', 'System Online');
            systemStatus.textContent = 'Healthy';
        } else {
            updateStatus('offline', 'System Error');
            systemStatus.textContent = 'Error';
        }
    } catch (error) {
        updateStatus('offline', 'Connection Failed');
        systemStatus.textContent = 'Offline';
        console.error('Health check failed:', error);
    }
}

// Update Status Indicator
function updateStatus(status, text) {
    statusDot.className = `status-dot ${status}`;
    statusText.textContent = text;
}

// Send Message
async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    // Add user message to chat
    addMessage(message, 'user');
    userInput.value = '';
    sendBtn.style.opacity = '0.5';

    // Show loading
    showLoading();

    try {
        const response = await fetch(`${API_BASE_URL}/query/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ question: message })
        });

        const data = await response.json();
        
        // Add bot response
        addMessage(data.answer, 'bot', data.sources);
        
        // Update stats
        queriesCount++;
        queriesCountEl.textContent = queriesCount;
        
    } catch (error) {
        addMessage('Sorry, I encountered an error processing your request. Please try again.', 'bot');
        console.error('Query failed:', error);
    } finally {
        hideLoading();
    }
}

// Ask Example Question
function askExample(question) {
    userInput.value = question;
    sendMessage();
}

// Add Message to Chat
function addMessage(content, sender, sources = null) {
    // Remove welcome message if it exists
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';

    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = content;

    messageContent.appendChild(bubble);

    // Add sources if available
    if (sources && sources.length > 0) {
        const sourcesDiv = document.createElement('div');
        sourcesDiv.className = 'message-sources';
        sourcesDiv.innerHTML = '<strong><i class="fas fa-link"></i> Sources:</strong>';

        sources.forEach(source => {
            const sourceItem = document.createElement('div');
            sourceItem.className = 'source-item';
            
            if (source.type === 'text') {
                sourceItem.innerHTML = `
                    <i class="fas fa-file-text"></i>
                    <span>Text: ${source.content}</span>
                `;
            } else if (source.type === 'image') {
                sourceItem.innerHTML = `
                    <i class="fas fa-image"></i>
                    <span>Image: ${source.file || source.image_file} (${formatFileSize(source.size)})</span>
                `;
                
                // Add actual image display
                const imageContainer = document.createElement('div');
                imageContainer.className = 'image-container';
                
                const img = document.createElement('img');
                img.className = 'source-image';
                img.src = `${API_BASE_URL}/images/${source.file || source.image_file}`;
                img.alt = source.file || source.image_file;
                img.onclick = function() {
                    openImageModal(this.src, this.alt);
                };
                img.onerror = function() {
                    // If image fails to load, show placeholder
                    this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgZmlsbD0iI2Y4ZjlmYSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2NjYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZSBSZWZlcmVuY2U8L3RleHQ+PC9zdmc+';
                    this.title = 'This is a reference to an image from the processed document';
                    this.onclick = null; // Remove click handler for placeholder
                };
                
                imageContainer.appendChild(img);
                sourceItem.appendChild(imageContainer);
            }
            
            sourcesDiv.appendChild(sourceItem);
        });

        messageContent.appendChild(sourcesDiv);
    }

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Clear Chat
function clearChat() {
    chatMessages.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">
                <i class="fas fa-robot"></i>
            </div>
            <h2>Intelligent Document Processing Assistant</h2>
            <p>Ask me anything about "Accelerate intelligent document processing with generative AI on AWS"! I can help you understand the concepts, AWS services, and implementation strategies.</p>
            <div class="example-questions">
                <h3>Ask about intelligent document processing:</h3>
                <div class="example-grid">
                    <button class="example-btn" onclick="askExample('What is intelligent document processing with generative AI?')">
                        <i class="fas fa-brain"></i> Main Concept
                    </button>
                    <button class="example-btn" onclick="askExample('Which AWS services are discussed for document processing?')">
                        <i class="fab fa-aws"></i> AWS Services
                    </button>
                    <button class="example-btn" onclick="askExample('How does generative AI accelerate document processing?')">
                        <i class="fas fa-rocket"></i> AI Acceleration
                    </button>
                    <button class="example-btn" onclick="askExample('What are the key business benefits mentioned?')">
                        <i class="fas fa-chart-line"></i> Business Benefits
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Download PDF
function downloadPDF() {
    // Direct download using EC2 IP
    window.location.href = 'http://54.80.134.121:8000/download-document/';
}

// Utility Functions
function showLoading() {
    loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    loadingOverlay.style.display = 'none';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Image Modal Functions
function openImageModal(src, alt) {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-image');
    modal.style.display = 'flex';
    modalImg.src = src;
    modalImg.alt = alt;
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    modal.style.display = 'none';
}

// Auto-refresh health check every 30 seconds
setInterval(checkSystemHealth, 30000);
