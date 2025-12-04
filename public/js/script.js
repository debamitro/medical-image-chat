document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chat-messages');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const imageUpload = document.getElementById('image-upload');
    const cameraCapture = document.getElementById('camera-capture');
    const systemPrompt = document.getElementById('system-prompt');
    let lastMessageCount = 0;

    // Function to add a message to the chat
    function addMessage(sender, text, image = null) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', sender);
        messageDiv.innerHTML = `<div>${text}</div>`;
        if (image) {
            const img = document.createElement('img');
            img.src = image;
            messageDiv.appendChild(img);
        }
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Function to update messages from server
    async function updateMessages() {
        try {
            const response = await fetch('/messages');
            if (response.ok) {
                const messages = await response.json();
                if (messages.length > lastMessageCount) {
                    chatMessages.innerHTML = '';
                    messages.forEach(msg => {
                        addMessage(msg.sender, msg.text, msg.image);
                    });
                    lastMessageCount = messages.length;
                }
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    }

    // Poll for new messages every 2 seconds
    setInterval(updateMessages, 2000);
    updateMessages(); // Initial fetch

    // Function to send a message
    async function sendMessage() {
        const text = messageInput.value.trim();
        if (text || imageUpload.files.length > 0 || cameraCapture.files.length > 0) {
            let imageData = null;
            if (imageUpload.files.length > 0) {
                imageData = await readFileAsDataURL(imageUpload.files[0]);
            } else if (cameraCapture.files.length > 0) {
                imageData = await readFileAsDataURL(cameraCapture.files[0]);
            }
            addMessage('user', text, imageData);
            messageInput.value = '';
            imageUpload.value = '';
            cameraCapture.value = '';

            const promptText = systemPrompt.value.trim();

            try {
                const response = await fetch('/send', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ text, image: imageData, systemPrompt: promptText }),
                });
                if (!response.ok) throw new Error('Failed to send message');
            } catch (error) {
                console.error('Error sending message:', error);
            }
        }
    }

    // Function to read file as data URL
    function readFileAsDataURL(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    // Event listeners
    sendButton.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    imageUpload.addEventListener('change', () => {
        if (imageUpload.files.length > 0) {
            messageInput.placeholder = `Attached: ${imageUpload.files[0].name}`;
        } else if (cameraCapture.files.length > 0) {
            messageInput.placeholder = `Attached: Captured Image`;
        } else {
            messageInput.placeholder = 'Type a message...';
        }
    });

    cameraCapture.addEventListener('change', () => {
        if (cameraCapture.files.length > 0) {
            messageInput.placeholder = `Attached: Captured Image`;
        } else if (imageUpload.files.length > 0) {
            messageInput.placeholder = `Attached: ${imageUpload.files[0].name}`;
        } else {
            messageInput.placeholder = 'Type a message...';
        }
    });
});
