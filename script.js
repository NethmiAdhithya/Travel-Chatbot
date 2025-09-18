// Bot Memory Storage
const botMemory = {
    learnedResponses: {}, // Stores learned Q&A pairs
    userPreferences: {    // Stores user details
        name: null,
        preferredDestination: null,
        travelStyle: null
    },
    // Add this new property for training mode
    trainingMode: {
        active: false,
        currentQuestion: null
    }
};



// voice-message
const voiceButton = document.getElementById('voice-message');
voiceButton.addEventListener('click', toggleVoiceRecognition);

let recognition;
let isRecording = false;

function toggleVoiceRecognition() {
    if (!isRecording) {
        startVoiceRecognition();
    } else {
        stopVoiceRecognition();
    }
}

function startVoiceRecognition() {

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        const message = createMessage("Your browser doesn't support speech recognition. Try Chrome or Edge.");
        chatBody.appendChild(message);
        chatBody.scrollTop = chatBody.scrollHeight;
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.start();
    isRecording = true;
    voiceButton.classList.add('recording');
    
    const levelIndicator = document.createElement('div');
    levelIndicator.className = 'voice-level';
    levelIndicator.style.width = '0%';
    voiceButton.appendChild(levelIndicator);

    recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    messageInput.value = transcript;
    
    if (transcript.trim()) {
        handleUserMessage({ 
            preventDefault: () => {},
            isVoice: true
        });
    }
};

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        stopVoiceRecognition();
        
        let errorMessage;
        switch(event.error) {
            case 'no-speech':
                errorMessage = "No speech detected. Try again.";
                break;
            case 'audio-capture':
                errorMessage = "No microphone found. Check your audio settings.";
                break;
            case 'not-allowed':
                errorMessage = "Microphone access denied. Please allow microphone access.";
                break;
            default:
                errorMessage = "Error occurred in speech recognition. Try again.";
        }
        
        const message = createMessage(errorMessage);
        chatBody.appendChild(message);
        chatBody.scrollTop = chatBody.scrollHeight;
    };

    recognition.onend = () => {
        stopVoiceRecognition();
    };

    if (voiceButton.querySelector('.voice-level')) {
        let level = 0;
        const levelInterval = setInterval(() => {
            if (!isRecording) {
                clearInterval(levelInterval);
                return;
            }
            level = Math.min(100, Math.max(0, level + (Math.random() > 0.5 ? 10 : -10)));
            voiceButton.querySelector('.voice-level').style.width = `${level}%`;
        }, 100);
    }
}

function stopVoiceRecognition() {
    if (recognition) {
        recognition.stop();
    }
    isRecording = false;
    voiceButton.classList.remove('recording');
    
    const levelIndicator = voiceButton.querySelector('.voice-level');
    if (levelIndicator) {
        levelIndicator.remove();
    }
}

function exportChatToTxt() {
    const messages = document.querySelectorAll('.message');
    let chatText = 'Wanderly Travel Assistant Chat History\n\n';
    const date = new Date();
    chatText += `Exported on: ${date.toLocaleString()}\n\n`;
    
    messages.forEach(message => {
        const isBot = message.classList.contains('bot-message');
        const sender = isBot ? 'Wanderly' : 'You';
        const isVoice = message.hasAttribute('data-voice'); 
        const text = message.querySelector('.message-text').textContent;
        
        chatText += `${sender}${isVoice ? ' (Voice)' : ''}: ${text}\n\n`;
    });
}




// Speech Synthesis
const speechButton = document.getElementById('toggle-speech');
let speechEnabled = false;
let speechSynth = window.speechSynthesis;
let voicesLoaded = false;

// Load voices when available
speechSynth.onvoiceschanged = function() {
    voicesLoaded = true;
};

// Initialize speech button
speechButton.addEventListener('click', toggleSpeech);

function toggleSpeech() {
    speechEnabled = !speechEnabled;
    speechButton.textContent = speechEnabled ? 'volume_up' : 'volume_off';
    speechButton.style.color = speechEnabled ? 'var(--white)' : 'rgba(255,255,255,0.7)';
    
    // If turning on speech, speak the last bot message
    if (speechEnabled) {
        const lastBotMessage = document.querySelector('.bot-message:last-child .message-text');
        if (lastBotMessage) {
            speakMessage(lastBotMessage.textContent);
        }
    } else {
        speechSynth.cancel();
    }
}

function speakMessage(text) {
    if (!speechEnabled || !speechSynth) return;
    
    // Clean up text for speech
    const cleanText = text.replace(/<[^>]*>?/gm, '')
                         .replace(/\n/g, ' ')
                         .replace(/\s+/g, ' ')
                         .trim();
    
    // Cancel any ongoing speech
    speechSynth.cancel();
    
    // Create utterance
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    // Get voices (wait if not loaded)
    let voices = speechSynth.getVoices();
    if (voices.length === 0 && !voicesLoaded) {
        speechSynth.onvoiceschanged = function() {
            voices = speechSynth.getVoices();
            setVoice(utterance, voices);
            speechSynth.speak(utterance);
        };
        return;
    }
    
    setVoice(utterance, voices);
    speechSynth.speak(utterance);
}

function setVoice(utterance, voices) {
    // Try to find a pleasant voice
    const preferredVoice = 
        voices.find(v => v.name.includes('Google') && v.lang.includes('en')) || 
        voices.find(v => v.lang.includes('en-US')) ||
        voices.find(v => v.lang.includes('en-GB')) ||
        voices.find(v => v.lang.includes('en'));
    
    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }
}




// Travel Information
const travelKnowledge = {
    itineraries: {
        "paris": {
            "3days": `Day 1: Eiffel Tower, Seine River Cruise, Louvre Museum
                     Day 2: Montmartre, Sacré-Cœur, Opera District
                     Day 3: Versailles Day Trip or Notre-Dame, Latin Quarter`,
            "5days": `Day 1-3: Same as above
                      Day 4: Musée d'Orsay, Saint-Germain-des-Prés
                      Day 5: Day trip to Disneyland Paris or Champagne region`
        },
        "tokyo": {
            "3days": `Day 1: Shibuya Crossing, Meiji Shrine, Harajuku
                     Day 2: Tsukiji Market, Ginza, Tokyo Tower
                     Day 3: Asakusa, Akihabara, Ueno Park`,
            "5days": `Day 1-3: Same as above
                      Day 4: Day trip to Nikko or Hakone
                      Day 5: Shinjuku, Odaiba, teamLab Borderless`
        },
        "bali": {
            "3days": `Day 1: Ubud Monkey Forest, Tegalalang Rice Terraces
                     Day 2: Uluwatu Temple, Kuta Beach
                     Day 3: Tanah Lot, Seminyak Beach`,
            "5days": `Day 1-3: Same as above
                      Day 4: Nusa Penida day trip
                      Day 5: Mount Batur sunrise trek`
        }
    },
    weather: {
        "paris": {
            spring: "Mild (10-20°C), occasional rain",
            summer: "Warm (20-30°C), mostly sunny",
            fall: "Cool (10-20°C), some rain",
            winter: "Cold (0-10°C), occasional snow"
        },
        "tokyo": {
            spring: "Mild (10-20°C), cherry blossom season",
            summer: "Hot and humid (25-35°C), rainy season in June",
            fall: "Cool (15-25°C), pleasant weather",
            winter: "Cold (0-10°C), little snow"
        },
        "bali": {
            dry: "Warm and dry (25-32°C), April-October",
            wet: "Hot and humid (26-31°C), November-March with short rain showers"
        },
        "New York": {
            dry: "Warm and dry (25-32°C), April-October",
            wet: "Hot and humid (25-35°C), rainy season in June"
        },
        "Rome": {
            dry: "Cool (15-25°C), pleasant weather",
            wet: "Hot and humid (26-31°C), November with short rain showers"
        }
    },
    transportation: {
        "paris": {
            metro: "Efficient metro system with 16 lines. Get a Navigo card for unlimited travel.",
            taxi: "Taxis are available but expensive. Use Uber or Bolt for better rates.",
            bike: "Vélib' bike-sharing system with stations throughout the city."
        },
        "tokyo": {
            metro: "Extensive and punctual subway system. Get a Suica or Pasmo card.",
            taxi: "Clean and safe but very expensive. Best for short distances.",
            train: "JR Yamanote Line circles central Tokyo. Very convenient for tourists."
        },
        "bali": {
            scooter: "Most popular way to get around. Rent for about $5/day.",
            taxi: "Use Blue Bird taxis (metered) or Grab ride-hailing app.",
            driver: "Hire a private driver for about $35/day for flexible touring."
        }
    },
    destinations: {
        "paris": {
            restaurants: [
                {
                    name: "Le Jules Verne",
                    type: "French fine dining",
                    price: "$$$$ (€150-€300 per person)",
                    specialty: "Modern French cuisine with Eiffel Tower views",
                    mustTry: "Duck foie gras, Grand Marnier soufflé",
                    location: "Eiffel Tower, 2nd floor",
                    photos: [
                        "https://images.unsplash.com/photo-1563612116625-3012372fccce?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1561154464-82e9adf32764?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Bistrot Paul Bert",
                    type: "Traditional bistro",
                    price: "$$ (€30-€60 per person)",
                    specialty: "Classic French dishes",
                    mustTry: "Steak frites, Paris-Brest dessert",
                    location: "11th arrondissement",
                    photos: [
                        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "L'As du Fallafel",
                    type: "Middle Eastern",
                    price: "$ (€10-€15 per person)",
                    specialty: "Falafel sandwiches",
                    mustTry: "Special falafel pita",
                    location: "Le Marais",
                    photos: [
                        "https://images.unsplash.com/photo-1512152272829-e3139592d56f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1565557623262-b51c2513a641?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                }
            ],
            images: [
                "https://images.unsplash.com/photo-1431274172761-fca41d930114?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1522093007474-d86e9bf7ba6f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
            ],
            map: `<div class="map-container">
                    <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d83998.947226773!2d2.277020643066406!3d48.8588377394121!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47e66e1f06e2b70f%3A0x40b82c3688c9460!2sParis%2C%20France!5e0!3m2!1sen!2sus!4v1620000000000!5m2!1sen!2sus" 
                         width="100%" height="300" style="border:0;border-radius:12px;" 
                         allowfullscreen="" loading="lazy"></iframe>
                  </div>`,
            description: "Paris, known as the 'City of Light' 💡, is very famous for its art, fashion, and noh? French cuisine. Must-see places are the Eiffel Tower, Louvre Museum, and Notre-Dame Cathedral, no? Don't forget to visit Montmartre's lovely streets and take a Seine River cruise during sunset time.",
            bestTime: "🌸 Spring season (April-June) or 🍂 Autumn (September-November) is best, no? Good weather and not too much crowd.",
            flights: "✈️ From America, return tickets usually around $600-$1200 (can find good deals in January-February time)",
            hotels: "🏨 Hotels average $150-$300 per night, no? Le Marais area is good for central location.",
            tips: "• Better to buy museum passes beforehand\n• Learn little bit French words - very useful\n• Must try proper croissants from local bakeries\n• Keep small change for toilet fees\n• Metro is best for getting around"
        },
        "tokyo": {
            restaurants: [
                {
                    name: "Sukiyabashi Jiro",
                    type: "Sushi (Michelin-starred)",
                    price: "$$$$ (¥30,000-¥40,000 per person)",
                    specialty: "Omakase sushi",
                    mustTry: "Otoro (fatty tuna), uni (sea urchin)",
                    location: "Ginza",
                    photos: [
                        "https://images.unsplash.com/photo-1563612116625-3012372fccce?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1561154464-82e9adf32764?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Ichiran Ramen",
                    type: "Ramen chain",
                    price: "$ (¥800-¥1,200 per person)",
                    specialty: "Tonkotsu ramen",
                    mustTry: "Classic ramen with extra pork",
                    location: "Multiple locations",
                    photos: [
                        "https://images.unsplash.com/photo-1563612116625-3012372fccce?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1623341214825-9f4f963727da?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Omoide Yokocho",
                    type: "Yakitori alley",
                    price: "$$ (¥2,000-¥4,000 per person)",
                    specialty: "Grilled skewers",
                    mustTry: "Negima (chicken and leek), tsukune (chicken meatballs)",
                    location: "Shinjuku",
                    photos: [
                        "https://images.unsplash.com/photo-1556911220-bff31c812dba?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1585032226651-759b368d7246?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                }
            ],
            images: [
                "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1492571350019-22de08371fd3?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
            ],
            map: `<div class="map-container">
            <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d207446.248147998!2d139.60078097910157!3d35.66844146395561!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x605d1b87f02e57e7%3A0x2e01618b22571b89!2sTokyo%2C%20Japan!5e0!3m2!1sen!2sus!4v1620000000000!5m2!1sen!2sus" 
            width="100%" height="300" style="border:0;border-radius:12px;" 
            allowfullscreen="" loading="lazy"></iframe>
            </div>`,
            description: "Tokyo is mixing ultramodern with traditional things, no? 🏯 Must see Shibuya Crossing, Tokyo Skytree, old temples, and cherry blossoms. Don't forget to eat proper sushi at Tsukiji Outer Market and visit those interesting themed cafes in Akihabara area.",
            bestTime: "🌸 March-April time is best for cherry blossoms (better to book early!) or 🍁 September-November for nice cool weather",
            flights: "✈️ From America, return flight prices around $800-$1500. Weekday flights maybe cheaper, no?",
            hotels: "🏨 Normally $100-$250 per night for hotels. Capsule hotels can find from $30, and proper ryokans from $150",
            tips: "• Must get Suica/Pasmo card for train travel\n• Try that conveyor belt sushi - very convenient\n• Go Meiji Shrine early morning to avoid crowd\n• Keep coins for vending machines\n• Take hotel address written in Japanese"
        },
        "bali": {
            restaurants: [
                {
                    name: "Locavore",
                    type: "Modern Indonesian (Michelin-starred)",
                    price: "$$$ (Rp1,000,000-1,500,000 per person)",
                    specialty: "Tasting menus with local ingredients",
                    mustTry: "7-course tasting menu",
                    location: "Ubud",
                    photos: [
                        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Warung Babi Guling Pak Dobiel",
                    type: "Local warung",
                    price: "$ (Rp50,000-100,000 per person)",
                    specialty: "Babi guling (suckling pig)",
                    mustTry: "Special babi guling plate",
                    location: "Denpasar",
                    photos: [
                        "https://images.unsplash.com/photo-1559847844-5315695dadae?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1544025162-d76694265947?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "La Lucciola",
                    type: "Italian/Mediterranean",
                    price: "$$ (Rp200,000-400,000 per person)",
                    specialty: "Seafood pasta",
                    mustTry: "Squid ink pasta, sunset cocktails",
                    location: "Seminyak beach",
                    photos: [
                        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                }
            ],
            images: [
                "https://images.unsplash.com/photo-1539367628448-4bc5c9d171c8?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1528164344705-47542687000d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1518544866330-95b331edbcd7?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
            ],
            map: `<div class="map-container">
            <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d126093.4345491206!2d115.08841893614524!3d-8.455471699999988!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd22f7520fca7d3%3A0x2872b62cc456cd84!2sBali%2C%20Indonesia!5e0!3m2!1sen!2sus!4v1620000000000!5m2!1sen!2sus" 
             width="100%" height="300" style="border:0;border-radius:12px;" 
             allowfullscreen="" loading="lazy"></iframe>
             </div>`,
             description: "Bali is like a proper tropical paradise, no? 🏝️ Got lush jungles, beautiful beaches, and very rich culture. Must visit Ubud's famous rice terraces, Uluwatu's cliff views, Seminyak's beaches, and don't miss the traditional dance shows.",
             bestTime: "☀️ April to October dry season is best time. July-August is peak season with many tourists, no?",
             flights: "✈️ From America, return flights around $900-$1600 usually with stop in Singapore or Jakarta",
             hotels: "🏨 Can find rooms $50-$200 per night. Those luxury villas with private pools start from $150 only",
             tips: "• Scooter rental is best for getting around\n• Must try nasi goreng and babi guling - very tasty!\n• Proper clothes needed for temple visits\n• Bargain at markets but be polite\n• Drink bottled water only"
        },
        "new york": {
            restaurants: [
                {
                    name: "Le Bernardin",
                    type: "French seafood (3 Michelin stars)",
                    price: "$$$$ ($200-$300 per person)",
                    specialty: "Exquisite seafood",
                    mustTry: "Tuna foie gras, black bass",
                    location: "Midtown Manhattan",
                    photos: [
                        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Katz's Delicatessen",
                    type: "Jewish deli",
                    price: "$$ ($15-$30 per person)",
                    specialty: "Pastrami sandwiches",
                    mustTry: "Pastrami on rye with mustard",
                    location: "Lower East Side",
                    photos: [
                        "https://images.unsplash.com/photo-1559847844-5315695dadae?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1544025162-d76694265947?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Joe's Pizza",
                    type: "Pizza",
                    price: "$ ($3-$5 per slice)",
                    specialty: "New York-style pizza",
                    mustTry: "Plain cheese slice",
                    location: "Greenwich Village",
                    photos: [
                        "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                }
            ],
            images: [
                "https://images.unsplash.com/photo-1499092346589-b9b6be3e94b2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
            ],
            map: `<div class="map-container">
            <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d193595.15830869428!2d-74.119763973046!3d40.69766374874458!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c24fa5d33f083b%3A0xc80b8f06e177fe62!2sNew%20York%2C%20NY%2C%20USA!5e0!3m2!1sen!2sus!4v1620000000000!5m2!1sen!2sus" 
             width="100%" height="300" style="border:0;border-radius:12px;" 
             allowfullscreen="" loading="lazy"></iframe>
             </div>`,
             description: "New York City 🗽 is having world-famous museums, Broadway shows, and all those famous landmarks, no? Must-see places include Central Park, Times Square, Statue of Liberty, and that big Metropolitan Museum of Art.",
             bestTime: "🌼 April-May spring time or 🍁 September-October autumn is best - weather is very nice those months",
             flights: "✈️ From within America, return tickets around $200-$600 depending where you're coming from",
             hotels: "🏨 Normally $200-$400 per night for hotels. Brooklyn area gives better value for money, no?",
             tips: "• Must get MetroCard for subway - very convenient\n• Some museums have free entry days - can save money\n• Proper New York pizza in Brooklyn is a must-try\n• Keep small bills for tips\n• Be careful with street food - some carts not clean"
        },
        "rome": {
            restaurants: [
                {
                    name: "La Pergola",
                    type: "Italian (3 Michelin stars)",
                    price: "$$$$ (€200-€300 per person)",
                    specialty: "Roman haute cuisine",
                    mustTry: "Fagottelli carbonara, tiramisu",
                    location: "Rome Cavalieri Hotel",
                    photos: [
                        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Roscioli",
                    type: "Roman trattoria/delicatessen",
                    price: "$$ (€30-€60 per person)",
                    specialty: "Traditional Roman dishes",
                    mustTry: "Cacio e pepe, amatriciana",
                    location: "Near Campo de' Fiori",
                    photos: [
                        "https://images.unsplash.com/photo-1559847844-5315695dadae?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1544025162-d76694265947?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                },
                {
                    name: "Supplizio",
                    type: "Street food",
                    price: "$ (€5-€10 per person)",
                    specialty: "Roman street food",
                    mustTry: "Supplì (fried rice balls), trapizzino",
                    location: "Piazza del Biscione",
                    photos: [
                        "https://images.unsplash.com/photo-1565557623262-b51c2513a641?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
                    ]
                }
            ],
            images: [
                "https://images.unsplash.com/photo-1529260830199-42c24126f198?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1552832230-c0197dd311b5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
                "https://images.unsplash.com/photo-1531572753322-ad063cecc140?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
            ],
            map: `<div class="map-container">
            <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d190028.2570982226!2d12.39591171298858!3d41.91024148836134!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x132f6196f9928ebb%3A0xb90f770693656e38!2sRome%2C%20Metropolitan%20City%20of%20Rome%20Capital%2C%20Italy!5e0!3m2!1sen!2sus!4v1620000000000!5m2!1sen!2sus" 
             width="100%" height="300" style="border:0;border-radius:12px;" 
             allowfullscreen="" loading="lazy"></iframe>
             </div>`,
             description: "Rome 🏛️ is like one big open-air museum, no? Full of ancient ruins, beautiful Renaissance art, and so much tasty Italian food. Must-see places are the Colosseum, Vatican City, Trevi Fountain, and must try proper pasta carbonara - very delicious!",
             bestTime: "🌷 April-May or 🍂 September-October is best time - not too hot and less crowd than summer season",
             flights: "✈️ From America, return flights usually $700-$1300. Winter time sometimes got good deals",
             hotels: "🏨 Normally $120-$250 per night. Trastevere area is good - very local feeling and nice restaurants",
             tips: "• Better to book Vatican tickets online before going - queues are very long\n• Must cover shoulders and knees for church visits\n• Try supplì - Roman fried rice balls, very tasty street food\n• Be careful of pickpockets in tourist areas\n• Restaurant service may feel slow - just relax and enjoy"
        }
    },
    activities: {
        "your name": "My name is wanderly, What is your name?",
        "honeymoon": "💑 Romantic destinations: Santorini (sunsets), Maldives (overwater bungalows), Paris (city romance), Bali (private villas), Kyoto (traditional ryokans). Need more specific recommendations?",
        "family": "👨‍👩‍👧‍👦 Family-friendly spots: Orlando (theme parks), Tokyo (DisneySea), San Diego (zoo & beaches), London (museums), Costa Rica (adventure & wildlife). What ages are traveling?",
        "adventure": "🧗‍♂️ Adventure travel ideas: New Zealand (bungee jumping), Nepal (trekking), Costa Rica (ziplining), South Africa (safari), Iceland (glacier hiking). What's your thrill level?",
        "luxury": "💎 Luxury escapes: Dubai (7-star hotels), Bora Bora (overwater bungalows), Amalfi Coast (cliffside villas), Kyoto (traditional ryokans), Seychelles (private islands). What's your budget?",
        "budget": "💰 Budget-friendly trips: Thailand (street food & hostels), Portugal (affordable Europe), Vietnam (great value), Mexico (all-inclusives), Greece (off-season deals). How much per day?"
    },
    howAreYou: [
        "I'm doing great, thanks for asking! Ready to help with your travel plans. ✈️",
        "I'm wonderful! The world is full of amazing places to explore. Where shall we go today? 🌍",
        "I'm excellent! Helping travelers like you always puts me in a good mood. 😊",
        "I'm fantastic! Just thinking about all the beautiful destinations out there. 🏝️",
        "I'm doing well, thank you! Excited to help plan your next adventure. 🗺️",
        "I'm in high spirits! There's nothing I love more than talking about travel. ✈️",
        "I'm splendid! The travel business is booming and I'm here to help. 🌆",
        "I'm terrific! Just updated my database with new travel info. Ready to assist! 📚",
        "I'm marvelous! Every day is a good day when you're exploring the world. 🌎",
        "I'm absolutely peachy! Let's make some travel magic happen. ✨"
    ],
    tips: [
        "📌 Pack versatile clothing that can be layered for changing weather conditions",
        "🌎 Learn basic phrases in the local language - 'please' and 'thank you' go a long way!",
        "💳 Notify your bank before traveling to avoid card freezes abroad",
        "🧳 Use packing cubes to organize your suitcase efficiently - they're a game changer!",
        "⏰ Arrive at airports 3 hours early for international flights - better safe than sorry",
        "📱 Download offline maps and translation apps before you go - cell data can be unreliable",
        "💧 Stay hydrated during flights to combat jet lag - and skip the alcohol!",
        "📸 Leave expensive jewelry at home to avoid drawing unwanted attention",
        "🛂 Make photocopies of important documents (passport, visas) in case of loss",
        "🍽️ Try local street food (from busy vendors) for authentic, affordable meals"
    ],
    commonQuestions: {
        "flights": "✈️ Best flight prices are typically found:\n• 2-3 months in advance for international\n• 1-2 months for domestic\n• Tuesday-Wednesday often cheapest\nTry Google Flights' price tracking. Need help finding flights to a specific destination?",
        "hotels": "🏨 Hotel tips:\n• Book refundable rates when possible\n• Compare prices on multiple sites\n• Consider location vs. price tradeoffs\n• Read recent reviews carefully\nNeed suggestions for a particular city?",
        "visa": "🛂 Visa requirements vary:\n• Many countries offer visa-free entry for short stays\n• Some require e-visas (apply online)\n• Others need embassy applications\nWhich country are you asking about?",
        "packing": "🧳 Packing essentials:\n• Travel documents + copies\n• Medications + prescriptions\n• Versatile clothing layers\n• Universal power adapter\n• Comfortable walking shoes\nNeed a destination-specific list?",
        "insurance": "🛡️ Travel insurance can cover:\n• Trip cancellations\n• Medical emergencies\n• Lost luggage\n• Travel delays\n• Emergency evacuation\nI recommend comparing policies at Squaremouth or InsureMyTrip",
        "currency": "💱 Money tips:\n• Notify your bank before travel\n• Get some local currency before arrival\n• Use ATMs for best exchange rates\n• Credit cards widely accepted (Visa/Mastercard)\n• Always have small bills for tips",
        "safety": "🔒 Travel safety:\n• Research areas to avoid\n• Use hotel safes\n• Be aware of common scams\n• Don't flash valuables\n• Trust your instincts\nWant specific safety tips for a destination?",
        "vaccinations": "💉 Health considerations:\n• Check CDC travel health notices\n• Some countries require yellow fever vaccine\n• Routine vaccines should be up-to-date\n• Consider travel health insurance\nWhich country are you visiting?",
        "best time": "📅 Best times to travel:\n• Europe: May-Jun or Sep-Oct\n• Caribbean: Dec-Apr (dry season)\n• Southeast Asia: Nov-Feb (cooler)\n• Australia: Sep-Nov (spring)\nNeed advice for a specific destination?"
    },
    greetings: [
        () => botMemory.userPreferences.name 
        ? `Welcome back, ${botMemory.userPreferences.name}! Where shall we explore today? 🌍` 
        : "Hello traveler! Where shall we explore today? 🌍",
        "Hi there! Ready to plan your next adventure? ✈️",
        "Welcome, fellow traveler! 🌎 Where shall we journey today?",
        "Greetings explorer! 🗺️ What adventure shall we plan?",
        "Hello globetrotter! ✈️ Ready to discover your next destination?",
        "Ahoy traveler! ⛵ Pack your bags - where to?",
        "Welcome back traveler! ✈️ Where shall we explore today?",
        "Hello vacation planner! 🏖️ Beach, city, or mountain escape?",
        "Greetings travel dreamer! 🌌 Where does your wanderlust lead?",
        "Ah, a fellow adventurer! 🏕️ Ready to plan your next expedition?",
        "Salutations, world wanderer! 🌍 Your travel wish is my command!",
        "Hey there explorer! 🗺️ Which destination calls to you?",
        "Greetings journey-seeker! ✈️ Ready to map out your trip?",
        "Hello travel enthusiast! 🏝️ Where shall we send you today?",
        "Welcome, adventure-seeker! 🏔️ What's your dream destination?"
    ],
    farewell: [
        "Happy travels! Come back if you need more tips.",
        "Safe journeys! May your adventures be wonderful ✈️",
        "Happy travels! May your journey be filled with wonder 🌈",
        "Until next time! May your travels be smooth 🌊",
        "Safe travels! Don't forget to send postcards 📮",
        "Journey well! May your adventures be plentiful 🌟",
        "Farewell explorer! Come back with stories to share 📖",
        "Travel safe! The world is waiting for you 🌎",
        "Wander wisely! Until your next adventure calls 🏔️",
        "See you later! Have an amazing trip! 🎒",
        "Bon voyage! Until our paths cross again ✈️",
        "Goodbye for now! The world is yours to explore 🌠",
        "Until your next adventure! Keep exploring 🗺️",
        "Safe travels! May your flights be on time ✈️",
        "Farewell traveler! Come back soon for more tips 🏕️",
        "Happy trails! Until we meet again 🌄",
        "Journey safely! Adventure awaits around every corner 🚀"
    ],
};





// Emoji Picker Functionality
document.addEventListener('DOMContentLoaded', function() {
    const emojiButton = document.querySelector('.chat-controls button:first-child');
    const emojiPicker = document.querySelector('.emoji-picker-container');
    const emojiCategories = document.querySelectorAll('.emoji-category');
    const emojiGrids = document.querySelectorAll('.emoji-grid');
    const messageInput = document.querySelector('.message-input');

    emojiGrids.forEach(grid => {
      const emojis = grid.textContent.trim().split(/\s+/);
      grid.innerHTML = '';
      emojis.forEach(emoji => {
        const span = document.createElement('span');
        span.textContent = emoji;
        grid.appendChild(span);
      });
    });
  
    emojiButton.addEventListener('click', (e) => {
      e.stopPropagation();
      emojiPicker.classList.toggle('active');
    });
  
    document.addEventListener('click', (e) => {
      if (!emojiPicker.contains(e.target) && e.target !== emojiButton) {
        emojiPicker.classList.remove('active');
      }
    });
  
    emojiCategories.forEach(category => {
      category.addEventListener('click', () => {
        const categoryName = category.dataset.category;
        
        emojiCategories.forEach(btn => btn.classList.remove('active'));
        category.classList.add('active');
        
        emojiGrids.forEach(grid => {
          grid.style.display = grid.id === categoryName ? 'flex' : 'none';
        });
      });
    });
  
    document.querySelectorAll('.emoji-grid span').forEach(emoji => {
      emoji.addEventListener('click', () => {
        messageInput.value += emoji.textContent;
        messageInput.focus();
        emojiPicker.classList.remove('active');
      });
    });
  });





// DOM Elements
const chatBody = document.querySelector(".chat-body");
const messageInput = document.querySelector(".message-input");
const sendButton = document.querySelector("#send-message");
const suggestionChips = document.querySelectorAll(".chip");





// Message element
const createMessage = (content, isBot = true, isVoice = false) => {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${isBot ? 'bot-message' : 'user-message'}`;
    
    if (isVoice) {
        messageDiv.setAttribute('data-voice', 'true');
    }
    
    if (isBot) {
        messageDiv.innerHTML = `
            <svg class="bot-avatar" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
                <path d="M12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
            <div class="message-text">${content}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="message-text">${content}</div>
        `;
    }
    
    return messageDiv;
};





// Typing indicator
const showTyping = () => {
    const typingDiv = document.createElement("div");
    typingDiv.className = "message bot-message";
    typingDiv.innerHTML = `
        <svg class="bot-avatar" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
            <path d="M12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
        </svg>
        <div class="message-text">
            <div class="thinking-indicator">
                <div class="dot"></div>
                <div class="dot"></div>
                <div class="dot"></div>
            </div>
        </div>
    `;
    chatBody.appendChild(typingDiv);
    return typingDiv;
};





// Generate bot response
function generateResponse(userMessage) {
    userMessage = userMessage.toLowerCase().trim();
    
    // 1. Check learned responses
    if (botMemory.learnedResponses[userMessage]) {
        return botMemory.learnedResponses[userMessage];
    }
    
    // 2. Check for personal info
    const personalResponse = checkForPersonalInfo(userMessage);
    if (personalResponse) return personalResponse;
    
    
    // "how are you" questions
    if (/how are you|how's it going|how do you feel|are you ok/i.test(userMessage)) {
        return getRandomResponse(travelKnowledge.howAreYou);
    }


    // Restaurant
    if (/(restaurants?|dining|eat|food|where to eat|best places? to eat)/i.test(userMessage)) {
        for (const dest in travelKnowledge.destinations) {
            if (userMessage.includes(dest)) {
                const restaurantsHTML = travelKnowledge.destinations[dest].restaurants
                    .map(rest => {
                        const photosHTML = rest.photos.map(photo => 
                            `<img src="${photo}" class="restaurant-photo" loading="lazy" alt="${rest.name}">`
                        ).join('');
                        
                        return `
                            <div class="restaurant-card">
                                <h4>${rest.name}</h4>
                                <div class="restaurant-photos">${photosHTML}</div>
                                <p><strong>Type:</strong> ${rest.type}</p>
                                <p><strong>Price:</strong> ${rest.price}</p>
                                <p><strong>Specialty:</strong> ${rest.specialty}</p>
                                <p><strong>Must try:</strong> ${rest.mustTry}</p>
                                <p><strong>Location:</strong> ${rest.location}</p>
                            </div>
                        `;
                    }).join('');
                
                return `
                    <p>Here are some great dining options in ${capitalize(dest)}:</p>
                    <div class="restaurants-container">${restaurantsHTML}</div>
                    <p>Ask me more about any specific restaurant!</p>
                `;
            }
        }
        return "I can recommend restaurants for any destination! Try asking:<br>'Best restaurants in Paris'<br>'Food places in Bali'";
    }


    // Travel plan
    if (/(itinerary|plan|schedule|things to do in|what to do in)/i.test(userMessage)) {
        for (const dest in travelKnowledge.destinations) {
            if (userMessage.includes(dest)) {
                const duration = userMessage.match(/\d+/)?.[0] || '3';
                return `Here's a ${duration}-day itinerary for ${capitalize(dest)}:
                        <div class="itinerary-box">
                            ${travelKnowledge.itineraries[dest][duration+'days'] || 
                             travelKnowledge.itineraries[dest]['3days']}
                        </div>`;
            }
        }
    }


    // Weather Information
    if (/(weather|temperature|climate|forecast)/i.test(userMessage)) {
        for (const dest in travelKnowledge.destinations) {
            if (userMessage.includes(dest)) {
                return `Weather in ${capitalize(dest)}:
                        <div class="weather-info">
                            <strong>Spring:</strong> ${travelKnowledge.weather[dest].spring}<br>
                            <strong>Summer:</strong> ${travelKnowledge.weather[dest].summer}<br>
                            <strong>Fall:</strong> ${travelKnowledge.weather[dest].fall}<br>
                            <strong>Winter:</strong> ${travelKnowledge.weather[dest].winter}
                        </div>`;
            }
        }
    }


    // Transportation guide
    if (/(transportation guide|get around|metro|subway|bus|taxi)/i.test(userMessage)) {
        for (const dest in travelKnowledge.destinations) {
            if (userMessage.includes(dest)) {
                const transport = travelKnowledge.transportation[dest];
                return `Getting around ${capitalize(dest)}:
                        <ul class="transport-list">
                            ${Object.entries(transport).map(([type, info]) => 
                             `<li><strong>${capitalize(type)}:</strong> ${info}</li>`).join('')}
                        </ul>`;
            }
        }
    }


    // Travel places list
    if (/(what (places|destinations)|list (places|destinations)|where can i go|travel places)/i.test(userMessage)) {
        const destinations = Object.keys(travelKnowledge.destinations);
        const destinationsList = destinations.map(dest => 
            `<li><strong>${capitalize(dest)}</strong> - ${travelKnowledge.destinations[dest].description.split('.')[0]}...</li>`
        ).join('');
        
        return `
            <p>I have detailed information about these amazing destinations:</p>
            <ul class="destinations-list">${destinationsList}</ul>
            <p>Ask about any of them for more details! For example:<br>
            "Tell me about Paris" or "Show me Tokyo photos"</p>
        `;
    }


    // Request Photos
    if (/(show|see|view|look at|photos?|images?|pictures?)/i.test(userMessage)) {
        for (const dest in travelKnowledge.destinations) {
            if (userMessage.includes(dest)) {
                const imagesHTML = travelKnowledge.destinations[dest].images
                    .map(img => `<img src="${img}" class="destination-image" alt="${dest}" loading="lazy">`)
                    .join('');
                return `
                    <p>Here are some beautiful photos of ${capitalize(dest)}:</p>
                    <div class="image-gallery">${imagesHTML}</div>
                    <p>Ask me about ${capitalize(dest)}'s attractions, hotels, or best time to visit!</p>
                `;
            }
        }
        return "I can show photos of any destination! Try asking:<br>'Show me photos of Paris'<br>'I want to see Tokyo images'<br>'Bali pictures please'";
    }


    // Strict map request detection
    const mapTriggers = [
        /show (me )?(the )?map (of|for)?/i,
        /(where is|location of) (.+)/i,
        /(map of) (.+)/i,
        /(how to reach|directions to) (.+)/i,
        /(.+) (map|location)/i
    ];


    // destination
function extractDestination(message) {
    const destinations = Object.keys(travelKnowledge.destinations);
    for (const dest of destinations) {
        if (message.includes(dest)) return dest;
    }
    return null;
}


    // Map requests
    for (const trigger of mapTriggers) {
        if (trigger.test(userMessage)) {
            const destination = extractDestination(userMessage);
            if (destination && travelKnowledge.destinations[destination]) {
                return `Here's the map for ${capitalize(destination)}: 
                        ${travelKnowledge.destinations[destination].map}`;
            }
        }
    }





    // Check for greetings
    if (/hi|hello|Hey traveler!|Hi there!|Hello explorer!|Hi adventurer!|Hello! Travel talk?|Hello jetsetter!|Hi! Wanderlust time!|Hey! Trip plans?|hey/.test(userMessage)) {
        return getRandomResponse(travelKnowledge.greetings);
    }
    
    // Check for goodbye
    if (/bye|Later!|Bye! Happy trails!|Ta-ta!|goodbye|Bye! Safe travels!|See ya!|Bye traveler!|see you/.test(userMessage)) {
        return getRandomResponse(travelKnowledge.farewell);
    }

    // Check for thank you
    if (/thanks|thank you|appreciate/.test(userMessage)) {
        return "You're very welcome! 😊 Happy to help with your travel plans. Is there anything else you'd like to know?";
    }
    
    // Check for destination 
    for (const dest in travelKnowledge.destinations) {
        if (userMessage.includes(dest)) {
            const info = travelKnowledge.destinations[dest];
            return `🌍 <strong>${capitalize(dest)} Travel Info</strong> 🌍<br><br>
                    ${info.description}<br><br>
                    <strong>Best Time:</strong> ${info.bestTime}<br>
                    <strong>Flights:</strong> ${info.flights}<br>
                    <strong>Hotels:</strong> ${info.hotels}`;
        }
    }

    // Check for activity types
    for (const [activity, response] of Object.entries(travelKnowledge.activities)) {
        if (userMessage.includes(activity)) {
            return response;
        }
    }
    
    // Check common questions
    for (const [keyword, response] of Object.entries(travelKnowledge.commonQuestions)) {
        if (userMessage.includes(keyword)) {
            return response;
        }
    }
    
    // Check for tips
    if (/tip|advice|recommendation|suggestion/.test(userMessage)) {
        return `✈️ <strong>Travel Tip:</strong> ${getRandomResponse(travelKnowledge.tips)}`;
    }
    
    // Check for budget questions
    if (/cheap|affordable|budget|save money|low cost/.test(userMessage)) {
        return travelKnowledge.activities.budget;
    }
    
    // Check for luxury questions
    if (/luxury|high end|expensive|splurge|5 star/.test(userMessage)) {
        return travelKnowledge.activities.luxury;
    }
    
    // Check for when to go
    if (/when to go|best time|best season|weather/.test(userMessage)) {
        return travelKnowledge.commonQuestions["best time"];
    }
    
    // Check for safety concerns
    if (/safe|safety|dangerous|crime|risk/.test(userMessage)) {
        return travelKnowledge.commonQuestions.safety;
    }
    
    // Default response
    setTimeout(() => {
        handleUnknownQuestion(userMessage);
    }, 1500);
    
    return getRandomResponse(travelKnowledge.default);
}

// Helper functions
const getRandomResponse = (responses) => {
    return responses[Math.floor(Math.random() * responses.length)];
};

const capitalize = (str) => {
    return str.split(' ').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
};





// Handle user message
const handleUserMessage = (e, isVoice = false) => {
    e.preventDefault();
    const message = messageInput.value.trim();
    if (!message) return;

    // Check if we're in training mode
    if (botMemory.trainingMode.active) {
    if (!botMemory.trainingMode.currentQuestion) {
        botMemory.trainingMode.currentQuestion = userMessage;
        return "Got it! Now please give me the answer for this question.";
    } else {
        botMemory.learnedResponses[botMemory.trainingMode.currentQuestion.toLowerCase()] = userMessage;
        botMemory.trainingMode.active = false;
        botMemory.trainingMode.currentQuestion = null;
        return "Thanks! I've learned this new response.";
    }
}


    // Add a function to export/import learned responses
function exportLearnedResponses() {
    const dataStr = JSON.stringify(botMemory.learnedResponses);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportName = 'wanderly-learned-responses.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportName);
    linkElement.click();
}

function importLearnedResponses(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            botMemory.learnedResponses = {...botMemory.learnedResponses, ...imported};
            
            const message = createMessage(`Successfully imported ${Object.keys(imported).length} learned responses!`);
            chatBody.appendChild(message);
            chatBody.scrollTop = chatBody.scrollHeight;
        } catch (error) {
            const message = createMessage("Error importing responses. Please check the file format.");
            chatBody.appendChild(message);
            chatBody.scrollTop = chatBody.scrollHeight;
        }
    };
    reader.readAsText(file);
}


// Add this function to handle training mode
function enableTrainingMode(question) {
    botMemory.trainingMode.active = true;
    botMemory.trainingMode.currentQuestion = question.toLowerCase();
    
    const trainingMessage = createMessage(`I'm still learning! How should I respond to: "${question}"?`);
    chatBody.appendChild(trainingMessage);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function disableTrainingMode() {
    botMemory.trainingMode.active = false;
    botMemory.trainingMode.currentQuestion = null;
}


    
    // Add user message
    chatBody.appendChild(createMessage(message, false, isVoice));
    messageInput.value = "";
    
    // Show typing indicator
    const typing = showTyping();
    chatBody.scrollTop = chatBody.scrollHeight;
    
    // Generate response after delay
    setTimeout(() => {
        typing.remove();
        const response = generateResponse(message);
        const messageElement = createMessage(response);
        chatBody.appendChild(messageElement);
        
        // Speak if enabled
        if (speechEnabled) speakMessage(response);
        
        chatBody.scrollTop = chatBody.scrollHeight;
    }, 1500 + Math.random() * 1000);
};



function trainBot(question) {
    // Show the question to the user
    const message = createMessage(`I don't know how to answer: "${question}". Please teach me the right response.`);
    chatBody.appendChild(message);
    // Create a temporary input field for the answer
    const inputContainer = document.createElement('div');
    inputContainer.className = 'training-input-container';
    inputContainer.innerHTML = `
        <input type="text" class="training-input" placeholder="Enter the correct response...">
        <button class="training-submit">Submit</button>
        <button class="training-cancel">Cancel</button>
    `;
    chatBody.appendChild(inputContainer);
    chatBody.scrollTop = chatBody.scrollHeight;
    // Focus on the input field
    const inputField = inputContainer.querySelector('.training-input');
    inputField.focus();
    // Handle submission
    inputContainer.querySelector('.training-submit').addEventListener('click', () => {
        const response = inputField.value.trim();
        if (response) {
            botMemory.learnedResponses[question.toLowerCase()] = response;
            const confirmation = createMessage(`Thanks! I'll remember to respond with "${response}" when asked "${question}"`);
            chatBody.appendChild(confirmation);
            inputContainer.remove();
            chatBody.scrollTop = chatBody.scrollHeight;
        }
    });
    // Handle cancellation
    inputContainer.querySelector('.training-cancel').addEventListener('click', () => {
        const message = createMessage("Okay, I won't learn this response.");
        chatBody.appendChild(message);
        inputContainer.remove();
        chatBody.scrollTop = chatBody.scrollHeight;
    });
}



// Check if question is unknown and prompt for teaching
function handleUnknownQuestion(question) {
    trainBot(question);
}

// Check for user personal info
function checkForPersonalInfo(message) {
    
    const nameMatch = message.match(/my name is (\w+)|i am (\w+)|call me (\w+)/i);
    if (nameMatch) {
        const name = nameMatch[1] || nameMatch[2] || nameMatch[3];
        botMemory.userPreferences.name = name;
        return `Nice to meet you, ${name}! How can I help with your travel plans today?`;
    }
    
    // Detect preferred destination
    const destinationMatch = message.match(/i love (\w+)|my favorite (?:place|destination) is (\w+)/i);
    if (destinationMatch) {
        const destination = destinationMatch[1] || destinationMatch[2];
        if (travelKnowledge.destinations[destination.toLowerCase()]) {
            botMemory.userPreferences.preferredDestination = destination.toLowerCase();
            return `I'll remember you love ${capitalize(destination)}! What would you like to know about it?`;
        }
    }
    
    return null;
}

// Event listeners
sendButton.addEventListener("click", handleUserMessage);
messageInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleUserMessage(e);
    }
});

// Quick suggestion chips
suggestionChips.forEach(chip => {
    chip.addEventListener("click", () => {
        messageInput.value = chip.textContent;
        handleUserMessage({ preventDefault: () => {} });
    });
});

document.getElementById('export-knowledge')?.addEventListener('click', exportLearnedResponses);
document.getElementById('import-knowledge')?.addEventListener('change', importLearnedResponses);



document.getElementById('export-chat').addEventListener('click', exportChatToTxt);

function exportChatToTxt() {
    const messages = document.querySelectorAll('.message');
    let chatText = 'Wanderly Travel Assistant Chat History\n\n';
    const date = new Date();
    chatText += `Exported on: ${date.toLocaleString()}\n\n`;
    
    messages.forEach(message => {
        const isBot = message.classList.contains('bot-message');
        const sender = isBot ? 'Wanderly' : 'You';
        const text = message.querySelector('.message-text').textContent;
        
        chatText += `${sender}: ${text}\n\n`;
    });
    
    // Create download link
    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wanderly-chat-${date.getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Show confirmation message
    const confirmation = createMessage('Chat exported successfully!');
    chatBody.appendChild(confirmation);
    setTimeout(() => {
        confirmation.remove();
    }, 2000);
}


