const finalSolution = "RIZZLERS";
const selectedScramble = ["Z", "I", "R", "E", "L", "S", "R", "Z"];

const entries = [
  {
    id: "asvanyborze",
    number: 1,
    clue: "Egy jó szombati nap, hova akartunk mi menni?",
    answer: "ÁSVÁNYBÖRZE",
    row: 6,
    col: 8,
    direction: "down",
    selectedIndex: 9,
  },
  {
    id: "misi",
    number: 2,
    clue: "Ki a világ legszebb pasija?",
    answer: "MISI",
    row: 12,
    col: 4,
    direction: "down",
    selectedIndex: 1,
  },
  {
    id: "joker",
    number: 3,
    clue: "Hoppá, ezt nem körözik?",
    answer: "JOKER",
    row: 3,
    col: 9,
    direction: "across",
    selectedIndex: 4,
  },
  {
    id: "kelet",
    number: 4,
    clue: "Legkomolyabb kávéhely?",
    answer: "KELET",
    row: 3,
    col: 11,
    direction: "down",
    selectedIndex: 3,
  },
  {
    id: "allinnpub",
    number: 5,
    clue: "Biliárdozni tudni kell?",
    answer: "ALL-INN PUB",
    row: 10,
    col: 3,
    direction: "across",
    selectedIndex: 1,
  },
  {
    id: "tarajosgote",
    number: 6,
    clue: "Legkomolyabb leitató központ (legenda)",
    answer: "TARAJOS GŐTE",
    row: 7,
    col: 2,
    direction: "across",
    selectedIndex: 6,
  },
  {
    id: "jager",
    number: 7,
    clue: "Nem iszunk többet, csak egy jó *",
    answer: "JÄGER",
    row: 9,
    col: 3,
    direction: "down",
    selectedIndex: 4,
  },
  {
    id: "rizs",
    number: 8,
    clue: "Minek a főzése kovácsolt össze?",
    answer: "RIZS",
    row: 13,
    col: 3,
    direction: "across",
    selectedIndex: 2,
  },
];

const gridElement = document.querySelector("#crosswordGrid");
const clueListElement = document.querySelector("#clueList");
const progressTextElement = document.querySelector("#progressText");
const letterChipsElement = document.querySelector("#letterChips");
const finalPanelElement = document.querySelector("#finalPanel");
const finalFormElement = document.querySelector("#finalForm");
const finalAnswerElement = document.querySelector("#finalAnswer");
const formMessageElement = document.querySelector("#formMessage");
const successScreenElement = document.querySelector("#successScreen");
const clearButtonElement = document.querySelector("#clearButton");

const cellsByKey = new Map();
const inputsByKey = new Map();
const clueButtonsById = new Map();
const entryById = new Map(entries.map((entry) => [entry.id, entry]));
let activeEntryId = entries[0].id;
let unlocked = false;

function answerLetters(answer) {
  return Array.from(answer).filter((character) => /[\p{L}]/u.test(character));
}

function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
}

function cellKey(row, col) {
  return `${row}:${col}`;
}

function getEntryCells(entry) {
  return answerLetters(entry.answer).map((letter, index) => ({
    letter,
    row: entry.direction === "down" ? entry.row + index : entry.row,
    col: entry.direction === "across" ? entry.col + index : entry.col,
    index,
  }));
}

function prepareCells() {
  entries.forEach((entry) => {
    getEntryCells(entry).forEach((cell) => {
      const key = cellKey(cell.row, cell.col);
      const normalizedLetter = normalize(cell.letter);
      if (!cellsByKey.has(key)) {
        cellsByKey.set(key, {
          row: cell.row,
          col: cell.col,
          solution: cell.letter,
          normalized: normalizedLetter,
          entries: [],
          numbers: [],
          selectedFor: [],
        });
      }

      const stored = cellsByKey.get(key);
      if (stored.normalized !== normalizedLetter) {
        throw new Error(`Crossword conflict at ${key}`);
      }

      stored.entries.push({ entryId: entry.id, index: cell.index });

      if (cell.index === 0) {
        stored.numbers.push(entry.number);
      }

      if (cell.index === entry.selectedIndex) {
        stored.selectedFor.push(entry.id);
      }
    });
  });
}

function getBounds() {
  const cells = Array.from(cellsByKey.values());
  return {
    minRow: Math.min(...cells.map((cell) => cell.row)),
    maxRow: Math.max(...cells.map((cell) => cell.row)),
    minCol: Math.min(...cells.map((cell) => cell.col)),
    maxCol: Math.max(...cells.map((cell) => cell.col)),
  };
}

function renderGrid() {
  const bounds = getBounds();
  const rowCount = bounds.maxRow - bounds.minRow + 1;
  const colCount = bounds.maxCol - bounds.minCol + 1;

  gridElement.style.gridTemplateColumns = `repeat(${colCount}, var(--cell-size))`;

  for (let row = bounds.minRow; row <= bounds.maxRow; row += 1) {
    for (let col = bounds.minCol; col <= bounds.maxCol; col += 1) {
      const key = cellKey(row, col);
      const cell = cellsByKey.get(key);

      if (!cell) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "empty-cell";
        gridElement.append(emptyCell);
        continue;
      }

      const input = document.createElement("input");
      input.className = "cell";
      input.type = "text";
      input.inputMode = "latin";
      input.autoComplete = "off";
      input.maxLength = 1;
      input.dataset.key = key;
      input.dataset.row = String(row);
      input.dataset.col = String(col);
      input.dataset.entries = cell.entries.map((item) => item.entryId).join(",");
      input.ariaLabel = `Rejtvény mező, ${cell.entries
        .map((item) => entryById.get(item.entryId).number)
        .join(" és ")}. kérdés`;

      if (cell.numbers.length) {
        const wrapper = document.createElement("label");
        wrapper.className = "cell-holder";
        wrapper.append(input);

        const number = document.createElement("span");
        number.className = "cell-number";
        number.textContent = cell.numbers.join("/");
        wrapper.append(number);

        gridElement.append(wrapper);
      } else {
        gridElement.append(input);
      }

      inputsByKey.set(key, input);
    }
  }

  gridElement.style.gridTemplateRows = `repeat(${rowCount}, var(--cell-size))`;
}

function renderClues() {
  entries.forEach((entry) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "clue-button";
    button.type = "button";
    button.dataset.entryId = entry.id;
    button.innerHTML = `
      <span class="clue-number">${entry.number}</span>
      <span class="clue-text">${entry.clue}</span>
      <span class="clue-state" aria-hidden="true"></span>
    `;
    button.addEventListener("click", () => {
      setActiveEntry(entry.id);
      focusFirstAvailableCell(entry);
    });
    item.append(button);
    clueListElement.append(item);
    clueButtonsById.set(entry.id, button);
  });
}

function renderLetterChips(revealed) {
  letterChipsElement.replaceChildren();
  selectedScramble.forEach((letter, index) => {
    const chip = document.createElement("span");
    chip.className = revealed ? "letter-chip" : "letter-chip is-hidden";
    chip.style.setProperty("--tilt", `${index % 2 === 0 ? -3 : 3}deg`);
    chip.style.animationDelay = `${index * 45}ms`;
    chip.textContent = revealed ? letter : "?";
    letterChipsElement.append(chip);
  });
}

function setActiveEntry(entryId) {
  activeEntryId = entryId;

  inputsByKey.forEach((input) => {
    const entryIds = input.dataset.entries.split(",");
    input.classList.toggle("is-active-word", entryIds.includes(entryId));
  });

  clueButtonsById.forEach((button, id) => {
    button.classList.toggle("is-active", id === entryId);
  });
}

function focusFirstAvailableCell(entry) {
  const firstOpenCell =
    getEntryCells(entry)
      .map((cell) => inputsByKey.get(cellKey(cell.row, cell.col)))
      .find((input) => input && !input.value) ||
    inputsByKey.get(cellKey(entry.row, entry.col));

  firstOpenCell?.focus();
  firstOpenCell?.select();
}

function getEntryValue(entry) {
  return getEntryCells(entry)
    .map((cell) => inputsByKey.get(cellKey(cell.row, cell.col))?.value || "")
    .join("");
}

function isEntryFilled(entry) {
  return getEntryCells(entry).every((cell) => {
    const input = inputsByKey.get(cellKey(cell.row, cell.col));
    return input && input.value.trim();
  });
}

function isEntryCorrect(entry) {
  return normalize(getEntryValue(entry)) === normalize(entry.answer);
}

function updateState() {
  let solvedCount = 0;

  inputsByKey.forEach((input, key) => {
    const cell = cellsByKey.get(key);
    const filledCorrectly = input.value && normalize(input.value) === cell.normalized;
    input.classList.toggle("is-correct", Boolean(filledCorrectly));
    input.classList.toggle("is-selected-letter", unlocked && cell.selectedFor.length > 0);
  });

  entries.forEach((entry) => {
    const solved = isEntryCorrect(entry);
    if (solved) {
      solvedCount += 1;
    }

    const button = clueButtonsById.get(entry.id);
    button.classList.toggle("is-solved", solved);
    button.querySelector(".clue-state").textContent = solved ? "OK" : "";
  });

  progressTextElement.textContent = `${solvedCount} / ${entries.length} kész`;

  if (solvedCount === entries.length && !unlocked) {
    unlockFinalPuzzle();
  }
}

function unlockFinalPuzzle() {
  unlocked = true;
  finalPanelElement.classList.remove("is-locked");
  formMessageElement.textContent = "Rakd össze a betűkből a végső szót.";
  renderLetterChips(true);

  inputsByKey.forEach((input) => {
    const cell = cellsByKey.get(input.dataset.key);
    input.classList.toggle("is-selected-letter", cell.selectedFor.length > 0);
  });

  finalAnswerElement.focus();
  finalPanelElement.scrollIntoView({ behavior: "smooth", block: "center" });
}

function moveWithinEntry(fromInput, step) {
  const entry = entryById.get(activeEntryId);
  const cells = getEntryCells(entry);
  const currentIndex = cells.findIndex(
    (cell) => cellKey(cell.row, cell.col) === fromInput.dataset.key,
  );
  const nextCell = cells[currentIndex + step];

  if (nextCell) {
    const nextInput = inputsByKey.get(cellKey(nextCell.row, nextCell.col));
    nextInput?.focus();
    nextInput?.select();
  }
}

function moveByGrid(fromInput, rowStep, colStep) {
  let row = Number(fromInput.dataset.row);
  let col = Number(fromInput.dataset.col);

  for (let distance = 0; distance < 16; distance += 1) {
    row += rowStep;
    col += colStep;
    const nextInput = inputsByKey.get(cellKey(row, col));
    if (nextInput) {
      const [entryId] = nextInput.dataset.entries.split(",");
      setActiveEntry(entryId);
      nextInput.focus();
      nextInput.select();
      return;
    }
  }
}

function fillEntryFromText(entry, text) {
  const letters = Array.from(text).filter((character) => /[\p{L}]/u.test(character));
  getEntryCells(entry).forEach((cell, index) => {
    const input = inputsByKey.get(cellKey(cell.row, cell.col));
    if (input && letters[index]) {
      input.value = letters[index].toUpperCase();
    }
  });
  updateState();
}

function handleInput(event) {
  const input = event.target;
  const value = Array.from(input.value).find((character) => /[\p{L}]/u.test(character));
  input.value = value ? value.toUpperCase() : "";

  const [entryId] = input.dataset.entries.split(",");
  if (!input.dataset.entries.split(",").includes(activeEntryId)) {
    setActiveEntry(entryId);
  }

  if (input.value) {
    moveWithinEntry(input, 1);
  }

  updateState();
}

function handleKeyDown(event) {
  const input = event.target;

  if (event.key === "Backspace" && !input.value) {
    event.preventDefault();
    moveWithinEntry(input, -1);
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveByGrid(input, 0, 1);
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveByGrid(input, 0, -1);
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    moveByGrid(input, 1, 0);
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    moveByGrid(input, -1, 0);
  }
}

function handlePaste(event) {
  const text = event.clipboardData?.getData("text") || "";
  if (!text) {
    return;
  }

  event.preventDefault();
  fillEntryFromText(entryById.get(activeEntryId), text);
}

function clearPuzzle() {
  inputsByKey.forEach((input) => {
    input.value = "";
    input.classList.remove("is-correct", "is-selected-letter");
  });
  unlocked = false;
  finalAnswerElement.value = "";
  finalPanelElement.classList.add("is-locked");
  successScreenElement.classList.remove("is-visible");
  successScreenElement.setAttribute("aria-hidden", "true");
  formMessageElement.textContent = "A betűk akkor jelennek meg, ha minden válasz stimmel.";
  renderLetterChips(false);
  setActiveEntry(entries[0].id);
  updateState();
}

function handleFinalSubmit(event) {
  event.preventDefault();

  if (!unlocked) {
    formMessageElement.textContent = "Előbb minden választ ki kell tölteni.";
    return;
  }

  if (normalize(finalAnswerElement.value) !== normalize(finalSolution)) {
    formMessageElement.textContent = "Nagyon közel a vibe, de ez még nem az.";
    finalAnswerElement.select();
    return;
  }

  formMessageElement.textContent = "Na ez már abszolút slay.";
  successScreenElement.classList.add("is-visible");
  successScreenElement.setAttribute("aria-hidden", "false");
  successScreenElement.scrollIntoView({ behavior: "smooth", block: "start" });
}

function attachEvents() {
  inputsByKey.forEach((input) => {
    input.addEventListener("focus", () => {
      const entryIds = input.dataset.entries.split(",");
      setActiveEntry(entryIds.includes(activeEntryId) ? activeEntryId : entryIds[0]);
    });
    input.addEventListener("input", handleInput);
    input.addEventListener("keydown", handleKeyDown);
    input.addEventListener("paste", handlePaste);
  });

  finalFormElement.addEventListener("submit", handleFinalSubmit);
  clearButtonElement.addEventListener("click", clearPuzzle);
}

prepareCells();
renderGrid();
renderClues();
renderLetterChips(false);
attachEvents();
setActiveEntry(activeEntryId);
updateState();
