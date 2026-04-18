import random
import json
import os
import logging
import requests

logger = logging.getLogger(__name__)

# ── Groq AI Setup ────────────────────────────────────────────────────────────
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"


def _generate_questions_with_ai(skill: str, num_questions: int = 10):
    """
    Call Groq AI (llama-3.3-70b) to generate skill-specific MCQ questions.
    Returns a list of dicts or None on failure.
    """
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return None

    prompt = f"""Generate exactly {num_questions} multiple choice questions to test someone's knowledge of "{skill}".

RULES:
- Questions must be specifically about {skill} concepts, tools, syntax, or best practices.
- Each question must have exactly 4 options with only 1 correct answer.
- Mix difficulty: some easy, some medium, some hard.
- Do NOT include generic questions. Every question must require actual knowledge of {skill}.

Return ONLY a valid JSON array, no markdown, no explanation:
[{{"q": "question text", "options": ["A", "B", "C", "D"], "answer": "correct option text"}}]"""

    try:
        resp = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": "llama-3.3-70b-versatile",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.7,
                "max_tokens": 4096,
            },
            timeout=15,
        )
        resp.raise_for_status()
        text = resp.json()["choices"][0]["message"]["content"].strip()

        # Strip markdown code fences if present
        if text.startswith("```"):
            text = text.split("\n", 1)[1] if "\n" in text else text[3:]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

        questions = json.loads(text)
        if not isinstance(questions, list) or len(questions) == 0:
            return None
        for q in questions:
            if not all(k in q for k in ("q", "options", "answer")):
                return None
            if len(q["options"]) != 4:
                return None
        logger.info(f"Groq AI generated {len(questions)} questions for '{skill}'")
        return questions[:num_questions]
    except Exception as e:
        logger.warning(f"Groq quiz generation failed for '{skill}': {e}")
        return None


class QuizGenerator:
    def __init__(self):
        self.question_banks = {
            "python": [
                {"q": "What is the output of print(2 ** 3)?", "options": ["6", "8", "9", "5"], "answer": "8"},
                {"q": "Which keyword is used to define a function?", "options": ["func", "def", "definition", "function"], "answer": "def"},
                {"q": "What data type is [1, 2, 3]?", "options": ["Tuple", "List", "Dictionary", "Set"], "answer": "List"},
                {"q": "How do you start a for loop?", "options": ["for x in y:", "loop x in y", "for each x in y", "x.loop()"], "answer": "for x in y:"},
                {"q": "Which is immutable?", "options": ["List", "Dictionary", "Set", "Tuple"], "answer": "Tuple"},
                {"q": "What does `len()` return?", "options": ["Length", "Last Item", "First Item", "Loop"], "answer": "Length"},
                {"q": "How to comment in Python?", "options": ["//", "#", "/* */", "<!-- -->"], "answer": "#"},
                {"q": "Output of `bool([])`?", "options": ["True", "False", "Error", "None"], "answer": "False"},
                {"q": "What is `None`?", "options": ["Zero", "Null value", "Empty String", "False"], "answer": "Null value"},
                {"q": "Operator for integer division?", "options": ["/", "//", "%", "#"], "answer": "//"},
                {"q": "Method to add to set?", "options": ["add()", "append()", "push()", "insert()"], "answer": "add()"},
                {"q": "Which is not a keyword?", "options": ["eval", "pass", "assert", "lambda"], "answer": "eval"},
                {"q": "Correct way to import?", "options": ["import math", "include math", "using math", "load math"], "answer": "import math"},
                {"q": "What is the result of 'a' + 'b'?", "options": ["ab", "a+b", "Error", "None"], "answer": "ab"},
                {"q": "Keyword for infinite loop?", "options": ["forever", "while True:", "loop:", "infinite"], "answer": "while True:"},
            ],
            "javascript": [
                {"q": "Which is not a primitive type?", "options": ["String", "Number", "Object", "Boolean"], "answer": "Object"},
                {"q": "How do you declare a constant?", "options": ["var", "let", "const", "def"], "answer": "const"},
                {"q": "What is 'NaN'?", "options": ["Not a Number", "Null", "Undefined", "Error"], "answer": "Not a Number"},
                {"q": "Which method adds to array end?", "options": ["push", "pop", "shift", "unshift"], "answer": "push"},
                {"q": "What is ===?", "options": ["Assignment", "Equality", "Strict Equality", "Inequality"], "answer": "Strict Equality"},
                {"q": "Output of `typeof []`?", "options": ["array", "list", "object", "undefined"], "answer": "object"},
                {"q": "DOM stands for?", "options": ["Document Object Model", "Data Object Model", "Disk Operating Mode", "None"], "answer": "Document Object Model"},
                {"q": "Default return of function?", "options": ["0", "null", "undefined", "false"], "answer": "undefined"},
                {"q": "Async function returns?", "options": ["Value", "Promise", "Error", "Callback"], "answer": "Promise"},
                {"q": "Keyword for current object?", "options": ["self", "this", "me", "object"], "answer": "this"},
            ],
            "react": [
                {"q": "Which hook is used for side effects?", "options": ["useState", "useEffect", "useContext", "useReducer"], "answer": "useEffect"},
                {"q": "How do you pass data to child components?", "options": ["State", "Props", "Context", "Redux"], "answer": "Props"},
                {"q": "What is JSX?", "options": ["Java XML", "JavaScript XML", "JSON XML", "Java Syntax"], "answer": "JavaScript XML"},
                {"q": "Hook for managing local state?", "options": ["useEffect", "useReducer", "useState", "useMemo"], "answer": "useState"},
                {"q": "What is the virtual DOM?", "options": ["A virus", "A lightweight copy of the DOM", "A heavy database", "None"], "answer": "A lightweight copy of the DOM"},
                {"q": "Context API avoids?", "options": ["Prop Drilling", "State", "Hooks", "CSS"], "answer": "Prop Drilling"},
                {"q": "Value of reference with `useRef`?", "options": [".value", ".current", ".ref", ".node"], "answer": ".current"},
                {"q": "Attribute for list rendering?", "options": ["id", "key", "index", "ref"], "answer": "key"},
                {"q": "React router hook for parameters?", "options": ["useParams", "useHistory", "useRoute", "useQuery"], "answer": "useParams"},
                {"q": "Purpose of `useMemo`?", "options": ["Memoize values", "Memoize functions", "Side effects", "Routing"], "answer": "Memoize values"},
            ],
            "machine learning": [
                {"q": "What is supervised learning?", "options": ["Learning with labeled data", "Learning without labels", "Learning with reinforcement", "Learning with clustering"], "answer": "Learning with labeled data"},
                {"q": "Which algorithm is used for classification?", "options": ["K-Means", "Linear Regression", "Decision Tree", "PCA"], "answer": "Decision Tree"},
                {"q": "What is the purpose of gradient descent?", "options": ["Classify data", "Optimize model parameters", "Cluster data", "Reduce dimensions"], "answer": "Optimize model parameters"},
                {"q": "What is overfitting?", "options": ["Model is too simple", "Model memorizes training data", "Model has too few features", "Model trains too fast"], "answer": "Model memorizes training data"},
                {"q": "Which algorithm is used for clustering?", "options": ["Linear Regression", "K-Means", "Logistic Regression", "SVM"], "answer": "K-Means"},
                {"q": "Which is a neural network activation function?", "options": ["MSE", "ReLU", "Accuracy", "Gradient"], "answer": "ReLU"},
                {"q": "Which is an ensemble learning method?", "options": ["Linear Regression", "Random Forest", "K-Means", "PCA"], "answer": "Random Forest"},
                {"q": "What is transfer learning?", "options": ["Training from scratch", "Using pre-trained models", "Clustering data", "Reducing dimensions"], "answer": "Using pre-trained models"},
                {"q": "What is the purpose of regularization?", "options": ["Increase model complexity", "Prevent overfitting", "Speed up training", "Visualize data"], "answer": "Prevent overfitting"},
                {"q": "Which metric is used for regression?", "options": ["Accuracy", "Precision", "MSE", "F1-Score"], "answer": "MSE"},
            ],
            "data science": [
                {"q": "Which library is used for data manipulation?", "options": ["NumPy", "Pandas", "Matplotlib", "Scikit-learn"], "answer": "Pandas"},
                {"q": "What does 'overfitting' mean?", "options": ["Model is too simple", "Model performs well on training but poorly on test data", "Model has too few features", "Model trains too fast"], "answer": "Model performs well on training but poorly on test data"},
                {"q": "What is a DataFrame in Pandas?", "options": ["A 1D array", "A 2D labeled data structure", "A dictionary", "A list"], "answer": "A 2D labeled data structure"},
                {"q": "Which algorithm is used for regression?", "options": ["K-Means", "Decision Tree", "Linear Regression", "K-NN"], "answer": "Linear Regression"},
                {"q": "What is a confusion matrix?", "options": ["A plot of features", "A table showing predictions vs actual values", "A correlation matrix", "A histogram"], "answer": "A table showing predictions vs actual values"},
                {"q": "Which library is used for visualization?", "options": ["Pandas", "NumPy", "Matplotlib", "Scikit-learn"], "answer": "Matplotlib"},
                {"q": "What is the purpose of PCA?", "options": ["Classification", "Dimensionality reduction", "Clustering", "Regression"], "answer": "Dimensionality reduction"},
                {"q": "What is a hyperparameter?", "options": ["Learned during training", "Set before training", "A feature in dataset", "An output variable"], "answer": "Set before training"},
                {"q": "What is the purpose of cross-validation?", "options": ["Increase complexity", "Assess model performance", "Reduce training time", "Visualize data"], "answer": "Assess model performance"},
                {"q": "Which metric is used for classification?", "options": ["MSE", "RMSE", "Accuracy", "R-squared"], "answer": "Accuracy"},
            ],
        }

    def generate_quiz(self, skill: str, num_questions: int = 5):
        """
        Generate quiz: tries Groq AI first, falls back to hardcoded banks.
        """
        skill_key = skill.lower().strip()

        # ── Step 1: Try AI generation ──
        ai_questions = _generate_questions_with_ai(skill, num_questions)
        if ai_questions:
            final = []
            for q in ai_questions:
                opts = q["options"][:]
                random.shuffle(opts)
                final.append({"q": q["q"], "options": opts, "answer": q["answer"]})
            return final

        # ── Step 2: Fallback to hardcoded banks ──
        pool = self.question_banks.get(skill_key)
        if not pool:
            for bank_key in self.question_banks:
                if bank_key in skill_key or skill_key in bank_key:
                    pool = self.question_banks[bank_key]
                    break

        if pool:
            questions = random.sample(pool, min(num_questions, len(pool)))
        else:
            s = skill
            questions = [
                {"q": f"What is the primary purpose of {s}?", "options": [f"To solve problems in the {s} domain", "To replace all other technologies", "To manage hardware only", "To create operating systems"], "answer": f"To solve problems in the {s} domain"},
                {"q": f"Which learning approach is most effective for mastering {s}?", "options": ["Hands-on projects and practice", "Only reading textbooks", "Memorizing syntax only", "Watching without practicing"], "answer": "Hands-on projects and practice"},
                {"q": f"How should you handle errors when working with {s}?", "options": ["Debug systematically and read error messages", "Ignore them completely", "Delete everything and restart", "Only ask others to fix them"], "answer": "Debug systematically and read error messages"},
                {"q": f"What role does documentation play in {s}?", "options": ["Essential for understanding concepts and APIs", "Completely unnecessary", "Only for beginners", "Replaces all learning"], "answer": "Essential for understanding concepts and APIs"},
                {"q": f"What is the importance of testing in {s}?", "options": ["Ensures reliability and catches bugs early", "Wastes development time", "Only needed for production", "Testing is optional"], "answer": "Ensures reliability and catches bugs early"},
                {"q": f"How do professionals validate their {s} skills?", "options": ["Building projects and contributing to community", "Only through certifications", "By memorizing definitions", "Through social media posts"], "answer": "Building projects and contributing to community"},
                {"q": f"What distinguishes an expert in {s}?", "options": ["Deep understanding and complex problem solving", "Number of certificates", "Years of passive exposure", "Memorizing documentation"], "answer": "Deep understanding and complex problem solving"},
                {"q": f"Best way to stay updated with {s}?", "options": ["Follow docs, communities, and practice regularly", "Only read old textbooks", "Avoid new updates", "Rely on one tutorial"], "answer": "Follow docs, communities, and practice regularly"},
                {"q": f"What is a prerequisite for learning {s}?", "options": ["Basic analytical thinking", "PhD in Computer Science", "10 years of experience", "No prerequisites exist"], "answer": "Basic analytical thinking"},
                {"q": f"Which practice improves work quality in {s}?", "options": ["Code review and peer feedback", "Working in isolation", "Never refactoring", "Skipping planning"], "answer": "Code review and peer feedback"},
            ]
            questions = random.sample(questions, min(num_questions, len(questions)))

        final = []
        for q in questions:
            opts = q["options"][:]
            random.shuffle(opts)
            final.append({"q": q["q"], "options": opts, "answer": q["answer"]})
        return final
