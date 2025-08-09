import React, { useState, useEffect, useCallback, useRef } from "react";

// --- Game Configuration ---
// To change the grid size, modify these constants. A larger number means a larger grid.
const DESKTOP_BOARD_SIZE = 15;
const MOBILE_BOARD_SIZE = 13; // Smaller grid for better visibility on mobile
// To change the snake's speed, modify this value. A lower number is faster.
const INITIAL_GAME_SPEED = 250; // ms

// --- Language and Translation Data ---
// To add a new language or change the sentences, edit this object.
// Make sure the `foodWords` and `sentences` arrays have the same number of items.
const translations = {
  en: {
    foodWords: [
      "You",
      "Can't",
      "Get",
      "Lost",
      "If",
      "You",
      "Don't",
      "Know",
      "Where",
      "You",
      "Are",
      "Going",
    ],
    sentences: [
      "_",
      "You _",
      "You Can't _",
      "You Can't Get _",
      "You Can't Get Lost _",
      "You Can't Get Lost If _",
      "You Can't Get Lost If You _",
      "You Can't Get Lost If You Don't _",
      "You Can't Get Lost If You Don't Know _",
      "You Can't Get Lost If You Don't Know Where _",
      "You Can't Get Lost If You Don't Know Where You _",
      "You Can't Get Lost If You Don't Know Where You Are _",
      "You Can't Get Lost If You Don't Know Where You Are Going",
    ],
    gameOver: "GAME OVER",
    paused: "PAUSED",
    restart: "RESTART",
    resume: "RESUME",
    chooseLang: "Choose Language",
    desktopInstructions: "Use Arrow Keys to Move. Press Spacebar to Pause.",
  },
  ar: {
    foodWords: [
      "لا",
      "يمكن",
      "ان",
      "تضيع",
      "ان",
      "كنت",
      "لا",
      "تعرف",
      "الى",
      "اين",
      "انت",
      "ذاهب",
    ],
    // **FIXED**: Arabic sentences are now in the correct logical order for RTL rendering.
    sentences: [
      "_",
      "لا _",
      "لا يمكن _",
      "لا يمكن ان _",
      "لا يمكن ان تضيع _",
      "لا يمكن ان تضيع ان _",
      "لا يمكن ان تضيع ان كنت _",
      "لا يمكن ان تضيع ان كنت لا _",
      "لا يمكن ان تضيع ان كنت لا تعرف _",
      "لا يمكن ان تضيع ان كنت لا تعرف الى _",
      "لا يمكن ان تضيع ان كنت لا تعرف الى اين _",
      "لا يمكن ان تضيع ان كنت لا تعرف الى اين انت _",
      "لا يمكن ان تضيع ان كنت لا تعرف الى اين انت ذاهب",
    ],
    gameOver: "انتهت اللعبة",
    paused: "متوقف مؤقتاً",
    restart: "إعادة",
    resume: "متابعة",
    chooseLang: "اختر اللغة",
    desktopInstructions:
      "استخدم الأسهم للحركة. اضغط على المسطرة للإيقاف المؤقت.",
  },
};

// --- Directions Enum ---
// A simple object to avoid using raw strings for directions, making the code cleaner and less prone to typos.
const Direction = {
  UP: "UP",
  DOWN: "DOWN",
  LEFT: "LEFT",
  RIGHT: "RIGHT",
};

// --- Helper: Custom Hook for Game Loop ---
// This is a robust way to handle `setInterval` in React. It ensures that the game loop
// always has access to the latest state without needing to be reset.
function useInterval(callback, delay) {
  const savedCallback = useRef();
  // Remember the latest callback.
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);
  // Set up the interval.
  useEffect(() => {
    function tick() {
      savedCallback.current();
    }
    if (delay !== null) {
      let id = setInterval(tick, delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

// --- Helper: Gets a random coordinate ---
// Finds a random {x, y} position on the board that is not currently occupied by the snake.
const getRandomCoordinate = (snake, boardSize) => {
  let newFoodPosition;
  do {
    newFoodPosition = {
      x: Math.floor(Math.random() * boardSize),
      y: Math.floor(Math.random() * boardSize),
    };
  } while (
    snake.some(
      (segment) =>
        segment.x === newFoodPosition.x && segment.y === newFoodPosition.y
    )
  );
  return newFoodPosition;
};

// --- Main App Component ---
export default function App() {
  // --- State Management ---
  const [boardSize, setBoardSize] = useState(DESKTOP_BOARD_SIZE); // The current grid size (changes for mobile/desktop)
  const [cellSize, setCellSize] = useState(20); // The size of each grid cell in pixels
  const [snake, setSnake] = useState([]); // An array of {x, y} coordinates representing the snake's body
  const [sentenceIndex, setSentenceIndex] = useState(0); // Index for SNAKE_SENTENCES and FOOD_WORDS arrays
  const [food, setFood] = useState({ position: { x: -1, y: -1 }, word: "" }); // The food's position and word
  const [direction, setDirection] = useState(Direction.RIGHT); // The snake's current direction
  const [isGameOver, setIsGameOver] = useState(false); // Flag for game over state
  const [isPaused, setIsPaused] = useState(true); // Flag for paused state
  const [isVictory, setIsVictory] = useState(false); // Flag for victory/infinity mode
  const [language, setLanguage] = useState(null); // The currently selected language ('en' or 'ar')
  const [isChoosingLanguage, setIsChoosingLanguage] = useState(true); // Flag to show the initial language selection screen

  // T is a shorthand for the current translation object, making it easy to access text.
  const T = translations[language] || translations.en;

  // --- Game Reset/Start Logic ---
  // This function resets all game states to their initial values. It's called at the beginning and on restart.
  const startGame = useCallback(
    (lang) => {
      const currentLang = lang || language || "en";
      if (lang) setLanguage(lang); // Set the language if a new one is chosen

      const startingSnake = [
        { x: Math.floor(boardSize / 2), y: Math.floor(boardSize / 2) },
      ];
      setSnake(startingSnake);
      setSentenceIndex(0);
      setFood({
        position: getRandomCoordinate(startingSnake, boardSize),
        word: translations[currentLang].foodWords[0],
      });
      setDirection(Direction.RIGHT);
      setIsGameOver(false);
      setIsVictory(false);
      setIsPaused(false);
      setIsChoosingLanguage(false);
    },
    [language, boardSize]
  );

  // --- Initial setup and screen resizing ---
  // This effect runs once when the component mounts and sets up responsive behavior.
  useEffect(() => {
    // Calculates the grid and cell size based on the screen dimensions.
    const updateLayout = () => {
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const isMobile = screenWidth < 768; // A simple check for mobile devices
      const currentBoardSize = isMobile
        ? MOBILE_BOARD_SIZE
        : DESKTOP_BOARD_SIZE;
      setBoardSize(currentBoardSize);

      // The divisor is smaller now to give the board more space on the screen.
      const newCellSize = Math.floor(
        Math.min(screenWidth, screenHeight) / (currentBoardSize + 2)
      );
      setCellSize(newCellSize);
    };
    updateLayout(); // Set initial size
    window.addEventListener("resize", updateLayout); // Add listener to resize with the window
    return () => window.removeEventListener("resize", updateLayout); // Cleanup listener
  }, []);

  // --- Keyboard Controls ---
  // This effect sets up the event listener for keyboard input.
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Prevent the browser's default action for arrow keys and spacebar (e.g., scrolling).
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
      ) {
        e.preventDefault();
      }
      // Toggle pause state if the game is not over.
      if (e.key === " " || e.key.toLowerCase() === "p") {
        if (!isGameOver) setIsPaused((p) => !p);
        return;
      }
      if (isPaused) return; // Ignore movement keys if paused.

      // Determine the new direction, preventing the snake from reversing on itself.
      let newDirection;
      switch (e.key) {
        case "ArrowUp":
          if (direction !== Direction.DOWN) newDirection = Direction.UP;
          break;
        case "ArrowDown":
          if (direction !== Direction.UP) newDirection = Direction.DOWN;
          break;
        case "ArrowLeft":
          if (direction !== Direction.RIGHT) newDirection = Direction.LEFT;
          break;
        case "ArrowRight":
          if (direction !== Direction.LEFT) newDirection = Direction.RIGHT;
          break;
        default:
          return;
      }
      if (newDirection) setDirection(newDirection);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [direction, isPaused, isGameOver]);

  // --- Game Loop Logic ---
  // This is the main game loop, running at the interval defined by INITIAL_GAME_SPEED.
  const gameTick = useCallback(() => {
    if (isPaused || isGameOver || isChoosingLanguage) return; // Do nothing if paused, game over, or choosing a language.

    let newSnake = [...snake];
    let head = { ...newSnake[0] };
    let currentDirection = direction;

    // --- Victory Mode Collision ---
    // In victory mode, collisions are not deadly. The snake turns right instead.
    if (isVictory) {
      const nextHead = { ...head }; // Predict the next head position
      switch (currentDirection) {
        case Direction.UP:
          nextHead.y -= 1;
          break;
        case Direction.DOWN:
          nextHead.y += 1;
          break;
        case Direction.LEFT:
          nextHead.x -= 1;
          break;
        case Direction.RIGHT:
          nextHead.x += 1;
          break;
      }
      const snakeBodySet = new Set(
        newSnake.slice(1).map((s) => `${s.x},${s.y}`)
      );
      // Check for collision with walls or self
      if (
        nextHead.x < 0 ||
        nextHead.x >= boardSize ||
        nextHead.y < 0 ||
        nextHead.y >= boardSize ||
        snakeBodySet.has(`${nextHead.x},${nextHead.y}`)
      ) {
        // Collision detected, turn right relative to the current direction
        let newDirection;
        if (currentDirection === Direction.UP) newDirection = Direction.RIGHT;
        else if (currentDirection === Direction.RIGHT)
          newDirection = Direction.DOWN;
        else if (currentDirection === Direction.DOWN)
          newDirection = Direction.LEFT;
        else if (currentDirection === Direction.LEFT)
          newDirection = Direction.UP;
        setDirection(newDirection); // Set state for the next tick
        currentDirection = newDirection; // Update for the current tick's move
      }
    }

    // --- Move Snake ---
    // Update the head's position based on the final direction for this tick.
    switch (currentDirection) {
      case Direction.UP:
        head.y -= 1;
        break;
      case Direction.DOWN:
        head.y += 1;
        break;
      case Direction.LEFT:
        head.x -= 1;
        break;
      case Direction.RIGHT:
        head.x += 1;
        break;
    }

    // --- Normal Collision ---
    // Before victory, collisions are deadly.
    if (!isVictory) {
      const snakeBodySet = new Set(
        newSnake.slice(1).map((s) => `${s.x},${s.y}`)
      );
      if (
        head.x < 0 ||
        head.x >= boardSize ||
        head.y < 0 ||
        head.y >= boardSize ||
        snakeBodySet.has(`${head.x},${head.y}`)
      ) {
        setIsGameOver(true);
        return;
      }
    }

    newSnake.unshift(head); // Add the new head to the front of the snake.

    // --- Food Eating Logic ---
    let ateFood = false;
    if (
      !isVictory &&
      head.x === food.position.x &&
      head.y === food.position.y
    ) {
      ateFood = true;
      const nextSentenceIndex = sentenceIndex + 1;
      setSentenceIndex(nextSentenceIndex);

      // Check if the last word has been eaten to trigger victory mode.
      if (nextSentenceIndex >= T.foodWords.length) {
        setIsVictory(true);
        setFood({ position: { x: -1, y: -1 }, word: "" }); // Hide food
      } else {
        // Get a new food item.
        setFood({
          position: getRandomCoordinate(newSnake, boardSize),
          word: T.foodWords[nextSentenceIndex],
        });
      }
    }

    // If food was not eaten, remove the tail segment. The snake only grows when it eats.
    if (!ateFood) {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [
    snake,
    direction,
    food,
    isPaused,
    isGameOver,
    sentenceIndex,
    isVictory,
    T,
    isChoosingLanguage,
    boardSize,
  ]);

  // Starts the game loop.
  useInterval(gameTick, INITIAL_GAME_SPEED);

  // Get the current sentence string based on the game's progress.
  const currentSentence = T.sentences[sentenceIndex];

  return (
    // Main container with Nokia-style background color. Responsive padding.
    <div
      className="w-screen h-screen flex flex-col items-center justify-center px-4 md:px-8"
      style={{ backgroundColor: "#c7d5a3", fontFamily: "monospace" }}
    >
      {/* CSS for animations and fonts */}
      <style>{`
        @keyframes blink { 50% { background-color: transparent; } }
        .pixel-font {
            font-family: 'VT323', monospace;
            image-rendering: pixelated;
            font-weight: bold; /* Make font bold */
        }
        /* Hides mobile controls on screens wider than 768px (tablets and desktops) */
        @media (min-width: 768px) {
          .mobile-controls {
            display: none;
          }
        }
      `}</style>
      <link
        href="https://fonts.googleapis.com/css2?family=VT323&display=swap"
        rel="stylesheet"
      />

      {/* Overlays are now outside the game board to cover the full screen */}
      {isChoosingLanguage && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center z-30"
          style={{ backgroundColor: "rgba(199, 213, 163, 0.9)" }}
        >
          <h2
            className="text-4xl md:text-5xl font-bold pixel-font mb-6 text-center"
            style={{ color: "#3a3f3b" }}
          >
            {T.chooseLang}
          </h2>
          <div className="flex flex-col md:flex-row gap-4">
            <button
              onClick={() => startGame("en")}
              className="px-6 py-2 pixel-font text-2xl"
              style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
            >
              English
            </button>
            <button
              onClick={() => startGame("ar")}
              className="px-6 py-2 pixel-font text-2xl"
              style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
            >
              العربية
            </button>
          </div>
        </div>
      )}
      {(isGameOver || isPaused) && !isChoosingLanguage && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center z-20 text-center"
          style={{ backgroundColor: "rgba(199, 213, 163, 0.8)" }}
        >
          <h2
            className="text-5xl font-bold pixel-font"
            style={{ color: "#3a3f3b" }}
          >
            {isGameOver ? T.gameOver : T.paused}
          </h2>
          <button
            onClick={
              isGameOver
                ? () => setIsChoosingLanguage(true)
                : () => setIsPaused(false)
            }
            className="mt-4 px-6 py-2 pixel-font text-2xl"
            style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
          >
            {isGameOver ? T.restart : T.resume}
          </button>
        </div>
      )}

      {/* The game board with a grid background */}
      <div
        className="relative shadow-inner"
        style={{
          width: boardSize * cellSize,
          height: boardSize * cellSize,
          backgroundColor: "#b4c394",
          border: `${Math.max(1, cellSize / 10)}px solid #3a3f3b`,
          backgroundImage: `
                linear-gradient(to right, #a9b98a 1px, transparent 1px),
                linear-gradient(to bottom, #a9b98a 1px, transparent 1px)
            `,
          backgroundSize: `${cellSize}px ${cellSize}px`,
        }}
      >
        {/* Render each segment of the snake individually */}
        {snake.map((segment, index) => {
          const isHead = index === 0;
          let content = "";
          let rotation = 0;

          // Determine the content for each segment
          if (isVictory) {
            // **FIXED**: Arabic victory sentence now reads correctly from head to tail.
            content =
              language === "ar"
                ? T.foodWords[index]
                : T.foodWords[T.foodWords.length - 1 - index];
          } else {
            // In normal mode
            if (isHead) {
              content = "_";
            } else {
              const sentenceAsWords = currentSentence
                .replace("_", "")
                .trim()
                .split(" ")
                .filter(Boolean);
              // English reads from tail to head (reverse), Arabic reads from head to tail (sequential)
              content =
                language === "ar"
                  ? sentenceAsWords[index - 1]
                  : sentenceAsWords[sentenceAsWords.length - index];
            }
          }

          // Determine rotation for all segments
          if (isHead) {
            if (direction === Direction.UP) rotation = -90;
            else if (direction === Direction.DOWN) rotation = 90;
            else if (direction === Direction.LEFT) rotation = 180;
          } else {
            const nextSegment = snake[index - 1];
            const dx = nextSegment.x - segment.x;
            const dy = nextSegment.y - segment.y;
            if (dx === 1) rotation = 0;
            else if (dx === -1) rotation = 180;
            else if (dy === 1) rotation = 90;
            else if (dy === -1) rotation = -90;
          }

          if (!content) return null; // Don't render a segment if it has no content.

          return (
            <div
              key={index}
              style={{
                position: "absolute",
                left: segment.x * cellSize,
                top: segment.y * cellSize,
                width: cellSize,
                height: cellSize,
                // The transition provides the smooth movement effect.
                transition: `left ${INITIAL_GAME_SPEED}ms linear, top ${INITIAL_GAME_SPEED}ms linear`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#3a3f3b",
                // The head blinks before victory.
                animation:
                  isHead && !isVictory ? "blink 1s step-end infinite" : "none",
                transform: `rotate(${rotation}deg)`,
              }}
            >
              <span
                className="pixel-font"
                style={{
                  color: "#c7d5a3",
                  fontSize:
                    isHead && !isVictory ? cellSize * 0.9 : cellSize * 0.5,
                  lineHeight: 1,
                  // Apply RTL direction for Arabic text to ensure correct rendering inside the rotated block.
                  direction: language === "ar" ? "rtl" : "ltr",
                }}
              >
                {content}
              </span>
            </div>
          );
        })}

        {/* Render Food Word */}
        {!isVictory && (
          <div
            className="absolute flex items-center justify-center"
            style={{
              left: food.position.x * cellSize,
              top: food.position.y * cellSize,
              width: cellSize,
              height: cellSize,
              backgroundColor: "#3a3f3b",
            }}
          >
            <span
              className="pixel-font"
              style={{
                color: "#c7d5a3",
                fontSize: cellSize * 0.5,
                lineHeight: 1,
              }}
            >
              {food.word}
            </span>
          </div>
        )}
      </div>

      {/* Mobile Controls - Corrected Flexbox Layout */}
      <div className="h-10 text-[#c7d5a3]">-</div>
      <div className="mt-4 flex flex-col items-center gap-1 w-full mobile-controls">
        {/* Up Button */}
        <button
          onClick={() =>
            direction !== Direction.DOWN && setDirection(Direction.UP)
          }
          className="p-3 pixel-font text-2xl"
          style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
        >
          ▲
        </button>
        {/* Middle Row */}
        <div className="flex w-full justify-around">
          <button
            onClick={() =>
              direction !== Direction.RIGHT && setDirection(Direction.LEFT)
            }
            className="p-3 pixel-font text-2xl"
            style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
          >
            ◀
          </button>
          <button
            onClick={() =>
              direction !== Direction.LEFT && setDirection(Direction.RIGHT)
            }
            className="p-3 pixel-font text-2xl"
            style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
          >
            ▶
          </button>
        </div>
        {/* Down Button */}
        <button
          onClick={() =>
            direction !== Direction.UP && setDirection(Direction.DOWN)
          }
          className="p-3 pixel-font text-2xl"
          style={{ backgroundColor: "#3a3f3b", color: "#c7d5a3" }}
        >
          ▼
        </button>
      </div>
      {/* Desktop Instructions - Hidden on mobile */}
      <div
        className="mt-4 text-center pixel-font hidden md:block"
        style={{ color: "#3a3f3b" }}
      >
        <p>{T.desktopInstructions}</p>
      </div>
    </div>
  );
}
