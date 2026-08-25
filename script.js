const input = document.querySelector('input');
const children = document.querySelectorAll('.child');
const cursor = document.querySelector('.cursor');

// Ensure the cursor state is correct as soon as the page loads
document.addEventListener('DOMContentLoaded', updateCursor);

// 1. Unified Event Listener for Buttons
Array.from(children).forEach(function (child) {
    // Prevent the input from losing focus when a button is clicked.
    child.addEventListener('mousedown', function(event) {
        event.preventDefault(); 
    });

    child.addEventListener('click', handleInput);
});

// 2. Single, Clean Input Handler
function handleInput(event) {
    input.focus();
    const childId = event.target.id;
    const childElement = document.getElementById(childId);

    if (childId === '=') {
        if (typeof computeAllResults === 'function') computeAllResults();
    } else {
        // Insert character exactly at the current cursor position
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = input.value.slice(0, start) + childElement.textContent + input.value.slice(end);
        
        // Advance cursor past the newly inserted character
        input.setSelectionRange(start + 1, start + 1);
    }
    
    updateCursor();
}

// 3. Updated Cursor Logic (Fixes Visibility, Ctrl+A, and Overlap)
function updateCursor() {
    // Hide the cursor completely if there is no text in the input
    if (!input.value) {
        cursor.style.display = 'none';
        return; 
    } 
    
    // Show the cursor if there is text
    cursor.style.display = 'block';

    // If text is selected (like Ctrl+A), place cursor at the end of the selection 
    const position = input.selectionDirection === 'backward' ? input.selectionStart : (input.selectionEnd || 0);
    const textBeforeCursor = input.value.slice(0, position);

    const measure = document.createElement('span');
    measure.style.position = 'absolute';
    measure.style.visibility = 'hidden';
    measure.style.whiteSpace = 'pre';
    
    // Explicitly copy font metrics to fix the slight overlap
    const computedStyle = getComputedStyle(input);
    measure.style.fontFamily = computedStyle.fontFamily;
    measure.style.fontSize = computedStyle.fontSize;
    measure.style.fontWeight = computedStyle.fontWeight;
    measure.style.letterSpacing = computedStyle.letterSpacing;
    measure.textContent = textBeforeCursor;

    document.body.appendChild(measure);

    const paddingLeft = parseFloat(computedStyle.paddingLeft);
    const paddingRight = parseFloat(computedStyle.paddingRight);
    const borderLeft = parseFloat(computedStyle.borderLeftWidth);

    const textWidth = measure.offsetWidth;
    const maxVisibleWidth = input.clientWidth - paddingLeft - paddingRight;

    // Auto-Scroll Logic
    if (textWidth - input.scrollLeft > maxVisibleWidth) {
        input.scrollLeft = textWidth - maxVisibleWidth; // Scroll right
    } else if (textWidth < input.scrollLeft) {
        input.scrollLeft = textWidth; // Scroll left
    }

    // Calculate position
    const rawCursorLeft = input.offsetLeft + borderLeft + paddingLeft + textWidth - input.scrollLeft;

    // Strict Boundary Clamping
    const minLeft = input.offsetLeft + borderLeft + paddingLeft;
    const maxLeft = input.offsetLeft + input.offsetWidth - borderLeft - paddingRight;
    
    cursor.style.left = `${Math.max(minLeft, Math.min(rawCursorLeft, maxLeft))}px`;

    document.body.removeChild(measure);
}

// 4. Input & Window Event Listeners
input.addEventListener('click', updateCursor);
input.addEventListener('keyup', updateCursor);
input.addEventListener('selectionchange', updateCursor); 

// 5. Keyboard Logic
document.addEventListener('keydown', function (event) {
    const allowedKeys = [
        '0', '1', '2', '3', '4',
        '5', '6', '7', '8', '9',
        '.', '+', '-', '*', '/',
        '='
    ];

    // CTRL + A
    if (event.ctrlKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        input.focus();
        input.select();
        updateCursor();
        return;
    }

    // BACKSPACE
    if (event.key === 'Backspace') {
        event.preventDefault();
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (start !== end) {
            input.value = input.value.slice(0, start) + input.value.slice(end);
            input.setSelectionRange(start, start);
        } else if (start > 0) {
            input.value = input.value.slice(0, start - 1) + input.value.slice(start);
            input.setSelectionRange(start - 1, start - 1);
        }
        updateCursor();
        return;
    }

    // DELETE
    if (event.key === 'Delete') {
        event.preventDefault();
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (start !== end) {
            input.value = input.value.slice(0, start) + input.value.slice(end);
            input.setSelectionRange(start, start);
        } else {
            input.value = input.value.slice(0, start) + input.value.slice(start + 1);
            input.setSelectionRange(start, start);
        }
        updateCursor();
        return;
    }

    // LEFT ARROW
    if(event.key === 'ArrowLeft') {
        event.preventDefault();
        const position = input.selectionStart;
        input.setSelectionRange(Math.max(0, position - 1), Math.max(0, position - 1));
        updateCursor();
        return;
    }

    // RIGHT ARROW
    if (event.key === 'ArrowRight') {
        event.preventDefault();
        const position = input.selectionStart;
        input.setSelectionRange(Math.min(input.value.length, position + 1), Math.min(input.value.length, position + 1));
        updateCursor();
        return;
    }

    // HOME
    if (event.key === 'Home') {
        event.preventDefault();
        input.setSelectionRange(0, 0);
        updateCursor();
        return;
    }

    // END
    if (event.key === 'End') {
        event.preventDefault();
        input.setSelectionRange(input.value.length, input.value.length);
        updateCursor();
        return;
    }
    
    // ENTER KEY 
    if (event.key === 'Enter') {
        event.preventDefault();
        if (typeof computeAllResults === 'function') computeAllResults();
        updateCursor(); 
        return;
    }

    // CALCULATOR KEYS
    if (allowedKeys.includes(event.key)) {
        event.preventDefault();
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (event.key === '=') {
            if (typeof computeAllResults === 'function') computeAllResults();
        } else {
            let char = event.key;
            if (char === '*') char = 'x'; // Map keyboard * to UI x
            
            input.value = input.value.slice(0, start) + char + input.value.slice(end);
            input.setSelectionRange(start + 1, start + 1);
        }
        
        updateCursor();
        return;
    }
});
function computeAllResults() {
    const expression = input.value;

    if (!expression) {
        return;
    }

    try {
        const result = evaluateExpression(expression);

        input.value = String(result);

        // Put the logical cursor at the end of the result
        input.setSelectionRange(input.value.length, input.value.length);

        updateCursor();
    } catch (error) {
        console.error(error);
        input.value = "Error";
        input.setSelectionRange(input.value.length, input.value.length);
        updateCursor();
    }
}


function evaluateExpression(expression) {
    const tokens = tokenize(expression);

    if (tokens.length === 0) {
        throw new Error("Empty expression");
    }

    const reducedTokens = [];

    let currentValue = Number(tokens[0]);

    for (let i = 1; i < tokens.length; i += 2) {
        const operator = tokens[i];
        const nextValue = Number(tokens[i + 1]);

        if (!Number.isFinite(nextValue)) {
            throw new Error("Invalid number");
        }

        if (operator === 'x') {
            currentValue *= nextValue;
        } else if (operator === '/') {
            if (nextValue === 0) {
                throw new Error("Division by zero");
            }

            currentValue /= nextValue;
        } else {
            // + and - are saved for the second stage
            reducedTokens.push(currentValue);
            reducedTokens.push(operator);

            currentValue = nextValue;
        }
    }

    // Add the final value
    reducedTokens.push(currentValue);

    // Second pass: handle + and -
    let result = Number(reducedTokens[0]);

    for (let i = 1; i < reducedTokens.length; i += 2) {
        const operator = reducedTokens[i];
        const value = Number(reducedTokens[i + 1]);

        if (operator === '+') {
            result += value;
        } else if (operator === '-') {
            result -= value;
        }
    }

    return result;
}


function tokenize(expression) {
    const tokens = [];
    let currentNumber = '';

    for (const character of expression) {

        // Build a number
        if (
            (character >= '0' && character <= '9') ||
            character === '.'
        ) {
            currentNumber += character;
            continue;
        }

        // We encountered an operator
        if (character === '+' || character === '-' ||
            character === 'x' || character === '/') {

            if (currentNumber === '') {
                throw new Error("Missing number");
            }

            const number = Number(currentNumber);

            if (!Number.isFinite(number)) {
                throw new Error("Invalid number");
            }

            tokens.push(number);
            tokens.push(character);

            currentNumber = '';
            continue;
        }

        throw new Error(`Invalid character: ${character}`);
    }

    // Push the final number
    if (currentNumber === '') {
        throw new Error("Expression cannot end with an operator");
    }

    const finalNumber = Number(currentNumber);

    if (!Number.isFinite(finalNumber)) {
        throw new Error("Invalid number");
    }

    tokens.push(finalNumber);

    return tokens;
}