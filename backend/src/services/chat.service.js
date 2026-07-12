/**
 * Mock AI Tutor RAG Q&A service to answer questions based on note text content.
 * @param {string} question - The student's question
 * @param {string} [noteContent] - Extracted text content of the note
 * @param {string} [noteTitle] - Title of the note
 * @returns {string} - AI Tutor response
 */
const generateTutorAnswer = (question, noteContent, noteTitle) => {
  const q = question.toLowerCase();
  
  if (noteContent && noteTitle) {
    const contentLower = noteContent.toLowerCase();
    
    // 1. Biology/Cell query
    if (q.includes('nucleus') || q.includes('control center') || q.includes('dna')) {
      if (contentLower.includes('nucleus')) {
        return `Based on your note "${noteTitle}": The nucleus acts as the cell's control center, containing DNA which replicates during division and coordinates metabolism.`;
      }
    }
    if (q.includes('mitochondria') || q.includes('atp') || q.includes('powerhouse') || q.includes('energy')) {
      if (contentLower.includes('mitochondria') || contentLower.includes('atp')) {
        return `According to your scanned note "${noteTitle}": The mitochondria are the cell's powerhouses, generating ATP molecules through aerobic respiration.`;
      }
    }
    if (q.includes('membrane') || q.includes('permeable') || q.includes('bilayer')) {
      if (contentLower.includes('membrane')) {
        return `Looking at your study note "${noteTitle}": The cell membrane is a semi-permeable bilayer regulating cell transport and protecting metabolic equilibrium.`;
      }
    }

    // 2. Electronics/AND Gate query
    if (q.includes('and gate') || q.includes('truth table') || q.includes('conjunction')) {
      if (contentLower.includes('and gate') || contentLower.includes('conjunction')) {
        return `Based on the digital electronics study card "${noteTitle}": The AND gate performs logical conjunction where output Y is active (1) only if inputs A AND B are simultaneously active (1).`;
      }
    }
    if (q.includes('boolean') || q.includes('algebra') || q.includes('y =')) {
      if (contentLower.includes('boolean') || contentLower.includes('formula')) {
        return `According to your digital logic note "${noteTitle}": Boolean logic maps inputs to output states. The formula for the AND gate is Y = A • B.`;
      }
    }

    // 3. Chemistry/pH query
    if (q.includes('ph') || q.includes('formula') || q.includes('calculate')) {
      if (contentLower.includes('ph') || contentLower.includes('logarithm')) {
        return `Looking at your chemistry note "${noteTitle}": The pH represents hydrogen ion concentrations. Formulated as pH = -log10[H+]. Acids are <7, bases are >7.`;
      }
    }
    if (q.includes('acid') || q.includes('base') || q.includes('proton')) {
      if (contentLower.includes('acid') || contentLower.includes('proton')) {
        return `Based on your scanned page "${noteTitle}": Acids are chemical species that donate protons (H+), whereas bases are species that accept protons.`;
      }
    }

    // 4. Physics/Lorentz query
    if (q.includes('lorentz') || q.includes('force') || q.includes('f =')) {
      if (contentLower.includes('lorentz') || contentLower.includes('force')) {
        return `According to your physics scan "${noteTitle}": The Lorentz force is the force acting on a moving charge: F = q(E + v x B). It acts perpendicular to velocity.`;
      }
    }
    if (q.includes('magnetic') || q.includes('field') || q.includes('flux')) {
      if (contentLower.includes('magnetic') || contentLower.includes('field')) {
        return `Looking at your physics note "${noteTitle}": Magnetic field vectors (B) represent perpendicular flux lines causing particles to deviate perpendicularly.`;
      }
    }

    // Generic note contextual answer if no keyword matches but note is present
    return `I analyzed your note "${noteTitle}" and found information about "${noteContent.substring(0, 80)}...". What specific equation, concept, or section would you like me to clarify?`;
  }

  // Generic General AI Tutor response if no note context is selected
  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return "Hello! I am your friendly AI study tutor. Select one of your uploaded notes using the context selector, or ask me any general study questions!";
  }
  if (q.includes('help') || q.includes('features')) {
    return "I can explain complex textbook concepts, calculate formulas, check logic truth tables, or answer homework questions directly from your scanned notes!";
  }
  
  return "I'm here to help you study! To answer questions using your scanned notes, make sure to select a note from the context dropdown at the top of the chat panel.";
};

module.exports = {
  generateTutorAnswer
};
