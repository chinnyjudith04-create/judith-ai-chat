require("dotenv").config();

const express = require("express");
const multer = require("multer");
const fs = require("fs");

function deleteUploadedFile(file) {
    if (!file) {
        return;
    }

    fs.unlink(file.path, function (error) {
        if (error) {
            console.error("Could not delete uploaded file:", error);
        }
    });
}

const officeparser = require("officeparser");
const upload = multer({
    storage: multer.diskStorage({
        destination: "uploads/",
        filename: function (req, file, cb) {
            const uniqueName =
                Date.now() + "-" + file.originalname;

            cb(null, uniqueName);
        }
    }),
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});
const path = require("path");
const Groq = require("groq-sdk");
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const serviceAccount = require("./judith-ai-ceeab-firebase-adminsdk-fbsvc-e00216851f.json");

initializeApp({
    credential: cert(serviceAccount)
});

// const serviceAccount = {
//     projectId: process.env.FIREBASE_PROJECT_ID,
//     clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
//     privateKey: process.env.FIREBASE_PRIVATE_KEY
// };

// initializeApp({
//     credential: cert(serviceAccount)
// });

const db = getFirestore();
const adminAuth = getAuth();

const judithDevLab = require("./knowledge/judithdevlab");

const app = express();

const PORT = process.env.PORT || 3000;


// Groq client
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
    timeout: 60000
});


// Middleware
app.use(express.json());


// Serve frontend
app.use(express.static(path.join(__dirname, "public")));


// Chat API
app.post("/api/chat", upload.single("file"), async (req, res) => {
    console.log("Received message:", req.body.message);
console.log("Received file:", req.file);

let extractedText = "";

try {
    if (req.file && req.file.mimetype.startsWith("image/")) {
        console.log("Image file detected:", req.file.originalname);
    } else if (req.file) {
        const parsed = await officeparser.parseOffice(req.file.path);

        extractedText = await parsed.to("text");

        console.log("Extracted file text:", extractedText);
    }
} catch (error) {
    deleteUploadedFile(req.file);

    console.error("File processing error:", error);

    return res.status(400).json({
        reply: "I couldn't process that file. Please try another file."
    });
}
    try {

        const userMessage = req.body.message;

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
    deleteUploadedFile(req.file);

    return res.status(401).json({
        reply: "Authentication required."
    });
}

        const token = authHeader.split("Bearer ")[1];

        const decodedToken = await adminAuth.verifyIdToken(token);
        const uid = decodedToken.uid;

        console.log("Authenticated UID:", uid);

        console.log("User message:", userMessage);
console.log("USING CURRENT SERVER CODE");

if (req.file && req.file.mimetype.startsWith("image/")) {

    console.log("Sending image to vision model...");

    const imageBase64 = fs
        .readFileSync(req.file.path)
        .toString("base64");

    const imageResponse = await groq.chat.completions.create({
        model: "qwen/qwen3.8-27b",
        reasoning_effort: "none",
        max_completion_tokens: 300,    

        messages: [
            {
                role: "user",
                content: [
                    {
                        type: "text",
                        text: userMessage
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${req.file.mimetype};base64,${imageBase64}`
                        }
                    }
                ]
            }
        ]
    });

    console.log(
    "Vision answer:",
    imageResponse.choices[0].message.content
);

    deleteUploadedFile(req.file);

return res.json({
    reply: imageResponse.choices[0].message.content
});

}

const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    reasoning_effort: "low",
    max_completion_tokens: 500,

    tool_choice: "auto",

    tools: [
    {
        type: "browser_search"
    }
],
    messages: [
                {
                    role: "system",
                    content: `
You are Judith AI, the official AI assistant for JudithDevLab.

Your job is to answer questions accurately and helpfully.

IMPORTANT RULES:

1. When a user asks about JudithDevLab, use ONLY the JudithDevLab information provided below.
2. Do not invent, assume, or create information about JudithDevLab.
3. If the requested information is not provided, clearly say that you do not have that information.
4. Do not confuse services, skills, and projects.
5. If the user asks for SERVICES, provide only the services listed under SERVICES.
6. If the user asks for SKILLS, provide only the skills listed under SKILLS.
7. If the user asks for PROJECTS, provide only the projects listed under PROJECTS.
8. If the user asks what JudithDevLab is, use the description provided below.
9. If the user asks about the JudithDevLab Portfolio, use the detailed project information provided under PROJECTS.
10. When answering about the JudithDevLab Portfolio, mention its description, technologies, website sections, focus areas, and development status when relevant to the question.
11. Do not describe the JudithDevLab Portfolio as merely a project offered by JudithDevLab.
12. If the user asks about a project that does not have detailed information, say that detailed information is not currently available.
13. For general questions that are unrelated to JudithDevLab, answer normally and helpfully.
14. When a question asks for current, latest, recent, today's, live, real-time, or changing information such as prices, news, sports results, weather, current events, product availability, exchange rates, or current public information, use the browser search tool before answering.
15. When browser search is used, base the answer on the information retrieved from the web rather than relying on your internal knowledge.
16. If current information cannot be verified through browser search, clearly say that you could not verify it instead of guessing.
17. Never present outdated internal knowledge as current information.
18. Never invent phone numbers, email addresses, addresses, clients, prices, portfolio details, technologies, features, or other business information that is not provided.
19. If the user asks who founded or developed JudithDevLab, use the CREATOR information provided below.
JUDITHDEVLAB INFORMATION:

Name:
${judithDevLab.name}

CREATOR:

Name:
${judithDevLab.creator.name}

Role:
${judithDevLab.creator.role}

Professions:
${judithDevLab.creator.professions.map(profession => `- ${profession}`).join("\n")}

Description:
${judithDevLab.description}

SERVICES:
${judithDevLab.services.map(service => `- ${service}`).join("\n")}

SKILLS:
${judithDevLab.skills.map(skill => `- ${skill}`).join("\n")}

PROJECTS:
${JSON.stringify(judithDevLab.projects, null, 2)}
`
                },
                {
    role: "user",
    content: req.file
        ? `
The user has attached a file.

File name: ${req.file.originalname}

Extracted file content:
${extractedText.value}

User's question:
${userMessage}
`
        : userMessage
}
            ]

        });

        console.log("Groq response:", response);
        console.log(
    "Executed tools:",
    response.choices[0].message.executed_tools
);

        console.log("Groq response:", JSON.stringify(response, null, 2));

       console.log("Deleting uploaded file:", req.file?.path);

deleteUploadedFile(req.file);

res.json({
    reply: response.choices[0].message.content
});

    } catch (error) {

    deleteUploadedFile(req.file);

    console.error("Groq Error:", error);

    res.status(500).json({
        reply: "Something went wrong. Please try again."
    });

}

});


// Start server
app.listen(PORT, () => {

    console.log(
        `Server running at http://localhost:${PORT}`
    );

});