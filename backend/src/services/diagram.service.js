const fs = require('fs');
const path = require('path');

/**
 * AI Diagram Analysis service to generate hotspots coordinates, labels, and explanations.
 * Supports OpenAI Vision API image analysis with local categorization fallback.
 * @param {string} filename - Name of the uploaded file
 * @param {string} category - Category string (biology, electronics, physics, chemistry)
 * @returns {Object} - Object containing { description: string, hotspots: Array }
 */
const analyzeDiagramImage = async (filename, category) => {
  const apiKey = process.env.OPENAI_API_KEY;
  const filePath = path.join(__dirname, '..', '..', 'uploads', filename);

  if (apiKey && apiKey !== 'your_openai_api_key_here' && apiKey.trim() !== '') {
    try {
      if (fs.existsSync(filePath)) {
        const imageBuffer = fs.readFileSync(filePath);
        const base64Image = imageBuffer.toString('base64');
        const ext = path.extname(filename).toLowerCase().replace('.', '');
        const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

        console.log(`Sending diagram image to OpenAI Chat Completions Vision API...`);
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: 'You are an AI study companion. You analyze diagrams and return structured JSON representing interactive hotspots.'
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: `Analyze this diagram image. Identify the general subject of the diagram (subject category suggestion: ${category || 'academic science'}).
Provide a comprehensive general description of the diagram.
Also, detect 3 key landmarks/components on the diagram to place interactive hotspots. For each landmark, define:
1. indicator: A single letter or number (e.g. A, B, C or 1, 2, 3)
2. title: short name of the component
3. description: functional definition of the component
4. coords: coordinate percentage position estimates relative to the top and left of the image (e.g. { "top": "35%", "left": "50%" })

You MUST reply ONLY with a raw JSON object containing "description" (string) and "hotspots" (array) matching the structure below. Do not wrap in markdown code blocks:
{
  "description": "Detailed explanation of the diagram subject...",
  "hotspots": [
    {
      "spotId": "dynamic-spot-1",
      "indicator": "A",
      "title": "Nucleus",
      "description": "Core cell genome center...",
      "coords": { "top": "40%", "left": "60%" }
    }
  ]
}`
                  },
                  {
                    type: 'image_url',
                    image_url: {
                      url: `data:${mimeType};base64,${base64Image}`
                    }
                  }
                ]
              }
            ],
            temperature: 0.2,
            response_format: { type: 'json_object' }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const parsed = JSON.parse(data.choices[0].message.content.trim());
          if (parsed.description && Array.isArray(parsed.hotspots)) {
            console.log("Successfully extracted diagram landmarks from OpenAI Vision API!");
            return {
              description: parsed.description,
              hotspots: parsed.hotspots.map((hs, idx) => ({
                spotId: hs.spotId || `dynamic-spot-${idx + 1}`,
                indicator: hs.indicator || `${idx + 1}`,
                title: hs.title || `Component ${idx + 1}`,
                description: hs.description || 'Landmark coordinate position identified.',
                coords: {
                  top: hs.coords?.top || '50%',
                  left: hs.coords?.left || '50%'
                }
              }))
            };
          }
        } else {
          console.warn(`OpenAI Vision API request failed: ${response.statusText}`);
        }
      }
    } catch (err) {
      console.warn("OpenAI Vision integration failed, using category fallback:", err.message);
    }
  }

  // Fallback to local mock analysis (existing implementation)
  const name = filename.toLowerCase();
  const cat = category ? category.toLowerCase() : '';

  // 1. Biology (Plant/Animal Cell)
  if (cat === 'biology' || name.includes('cell') || name.includes('plant') || name.includes('animal') || name.includes('organelle')) {
    return {
      description: "This biology diagram represents a eukaryotic cell structure. It maps the spatial distribution of membrane-bound organelles suspended in cytogel, illustrating how metabolic transcription and ATP energy production are organized within cellular compartments.",
      hotspots: [
        {
          spotId: 'bio-spot-1',
          indicator: 'A',
          title: 'Cell Nucleus',
          description: 'The membrane-bound organelle containing the genetic material (DNA) and acting as the control center for cell replication and protein synthesis transcription.',
          coords: { top: '35%', left: '50%' }
        },
        {
          spotId: 'bio-spot-2',
          indicator: 'B',
          title: 'Mitochondria',
          description: 'Often referred to as the powerhouse of the cell. Double-membrane organelles responsible for generating adenosine triphosphate (ATP) via aerobic cellular respiration.',
          coords: { top: '65%', left: '30%' }
        },
        {
          spotId: 'bio-spot-3',
          indicator: 'C',
          title: 'Cell Membrane',
          description: 'A selectively-permeable phospholipid bilayer that surrounds the cell cytoplasm, regulating the import and export of cellular ions and macromolecule nutrients.',
          coords: { top: '15%', left: '75%' }
        }
      ]
    };
  }

  // 2. Electronics (Logic Gate Circuit)
  if (cat === 'electronics' || name.includes('gate') || name.includes('logic') || name.includes('circuit') || name.includes('boolean')) {
    return {
      description: "This digital schematic represents a logic gate circuit mapping binary input flows. It demonstrates boolean conjunction processing where terminal inputs are combined mathematically to evaluate a single output status equation.",
      hotspots: [
        {
          spotId: 'elec-spot-1',
          indicator: '1',
          title: 'Input Terminal A',
          description: 'First digital logic input line. Represents a boolean value (0/False or 1/True) connected to the logic gate pins.',
          coords: { top: '25%', left: '15%' }
        },
        {
          spotId: 'elec-spot-2',
          indicator: '2',
          title: 'Input Terminal B',
          description: 'Second digital logic input line. Operates in parallel with Input A to determine the logic operation truth values.',
          coords: { top: '75%', left: '15%' }
        },
        {
          spotId: 'elec-spot-3',
          indicator: '3',
          title: 'AND Gate Body',
          description: 'The core logic gate processor. Output is High (1) only if both Input A and Input B terminals are active high.',
          coords: { top: '50%', left: '50%' }
        },
        {
          spotId: 'elec-spot-4',
          indicator: 'Y',
          title: 'Output Terminal Y',
          description: 'The final logic evaluation result line. Represents the evaluated state equation: Y = A AND B.',
          coords: { top: '50%', left: '85%' }
        }
      ]
    };
  }

  // 3. Physics (Electromagnetic Lorentz Field)
  if (cat === 'physics' || name.includes('magnetic') || name.includes('field') || name.includes('force') || name.includes('physics') || name.includes('circuit')) {
    return {
      description: "This physics diagram outlines the physical mechanics of electromagnetic force interactions. It visualizes the Lorentz force vector equations acting on a moving charged particle within a perpendicular magnetic field flux vector array.",
      hotspots: [
        {
          spotId: 'phys-spot-1',
          indicator: 'B',
          title: 'Magnetic Field Vectors (B)',
          description: 'Uniform magnetic flux vectors pointing perpendicularly relative to particle velocity, measured in Teslas.',
          coords: { top: '20%', left: '45%' }
        },
        {
          spotId: 'phys-spot-2',
          indicator: 'V',
          title: 'Velocity Vector (v)',
          description: 'Initial travel velocity vector of the charged particle moving perpendicularly through the magnetic flux lines.',
          coords: { top: '70%', left: '20%' }
        },
        {
          spotId: 'phys-spot-3',
          indicator: 'F',
          title: 'Lorentz Force Vector (F)',
          description: 'The resulting physical force vector acting perpendicular to both velocity and field: F = q(v x B).',
          coords: { top: '40%', left: '70%' }
        }
      ]
    };
  }

  // 4. Default / Chemistry (Molecular Bond Structures)
  return {
    description: "This chemistry diagram details the molecular covalent bond configurations between elements. It visualizes the spatial geometry, polar balances, and shared valence electron orbitals within the compound molecular structure.",
    hotspots: [
      {
        spotId: 'chem-spot-1',
        indicator: 'H1',
        title: 'Hydrogen Nucleus',
        description: 'Single proton element acting as the electron donor in covalent shared bonding configurations.',
        coords: { top: '20%', left: '20%' }
      },
      {
        spotId: 'chem-spot-2',
        indicator: 'O',
        title: 'Oxygen Atom Core',
        description: 'Highly electronegative central core, forming covalent bonds by sharing valence electrons with surrounding hydrogen elements.',
        coords: { top: '50%', left: '50%' }
      },
      {
        spotId: 'chem-spot-3',
        indicator: 'H2',
        title: 'Hydrogen Nucleus 2',
        description: 'Second proton forming the structured covalent polar water molecule H2O compound.',
        coords: { top: '80%', left: '80%' }
      }
    ]
  };
};

module.exports = {
  analyzeDiagramImage
};
