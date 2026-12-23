/* Illustrative sample data for the MECC concept demo. Not real MECC content. */
window.MECC = (function () {
  const GRADES = ["K","1","2","3","4","5","6","7","8","9-10","11-12"];
  const SUBJECTS = [
    { id: "ELA", name: "English Language Arts", launch: true },
    { id: "MATH", name: "Mathematics" },
    { id: "SCI", name: "Science" },
    { id: "SS", name: "Social Studies" },
    { id: "HEPE", name: "Health Enhancement & PE" },
    { id: "CS", name: "Computer Science" },
    { id: "WL", name: "World Languages" },
    { id: "ARTS", name: "Arts" },
    { id: "LIB", name: "Library Media" },
    { id: "CTE", name: "Career Technical Education" },
    { id: "BUS", name: "Business Literacy" },
    { id: "EP", name: "English Proficiency" }
  ];
  const TYPES = ["Lesson Plan","Unit Map","Assessment","Pacing Guide","Proficiency Scale","Context Map","Vertical Alignment","Template"];
  const DISTRICTS = ["MECC Consortium (shared)","Sample District A","Sample District B","Sample District C","Sample District D"];

  // Headings organize standards; resources attach to standards, not headings (Q&A #27).
  const headings = [
    { id: "H-K-RFO", subject: "ELA", grade: "K", title: "Reading Foundational Skills" },
    { id: "H-K-RL", subject: "ELA", grade: "K", title: "Reading Literature" },
    { id: "H-K-W", subject: "ELA", grade: "K", title: "Writing" },
    { id: "H-3-RFO", subject: "ELA", grade: "3", title: "Reading Foundational Skills" },
    { id: "H-3-RI", subject: "ELA", grade: "3", title: "Reading Informational Text" },
    { id: "H-7-W", subject: "ELA", grade: "7", title: "Writing · Argumentative Writing" },
    { id: "H-7-RL", subject: "ELA", grade: "7", title: "Reading Literature" },
    { id: "H-910-W", subject: "ELA", grade: "9-10", title: "Writing · Informative Writing" },
    { id: "H-3-NBT", subject: "MATH", grade: "3", title: "Number and Operations in Base Ten" },
    { id: "H-3-OA", subject: "MATH", grade: "3", title: "Operations and Algebraic Thinking" },
    { id: "H-5-ESS", subject: "SCI", grade: "5", title: "Earth and Space Science" },
    { id: "H-8-HIST", subject: "SS", grade: "8", title: "History · Including Tribal Histories" }
  ];

  const S = (code, heading, text, priority, bundle, extra) => Object.assign({ code, heading, text, priority: !!priority, bundle: bundle || null, status: "current" }, extra || {});
  const standards = [
    S("MT.K.RFO.1.c", "H-K-RFO", "Locate essential text features of a book.", true, "B-K-1"),
    S("MT.K.RFO.1.b", "H-K-RFO", "Recognize distinguishing features of a sentence.", false, "B-K-1"),
    S("MT.K.RFO.1.a", "H-K-RFO", "Follow words from left to right, top to bottom, and page by page.", false, "B-K-1"),
    S("MT.K.RFO.2.b", "H-K-RFO", "Orally blend phonemes in CVC words with automaticity.", true, "B-K-2"),
    S("MT.K.RFO.2.a", "H-K-RFO", "Orally segment phonemes in CVC words automatically.", false, "B-K-2"),
    S("MT.K.RFO.3.a", "H-K-RFO", "Name and produce the most common sounds for all consonants.", true, "B-K-3"),
    S("MT.K.RFO.3.c", "H-K-RFO", "Demonstrate knowledge of phoneme-grapheme relationships between vowel graphemes and short vowel phonemes.", true, "B-K-3"),
    S("MT.K.RL.1", "H-K-RL", "With prompting and support, ask and answer questions about key details in a text.", false),
    S("MT.K.W.3", "H-K-W", "Use a combination of drawing, dictating, and writing to narrate a single event.", false),
    S("MT.3.RFO.3", "H-3-RFO", "Know and apply grade-level phonics and word analysis skills in decoding words.", true, "B-3-1"),
    S("MT.3.RFO.4", "H-3-RFO", "Read with sufficient accuracy and fluency to support comprehension.", false, "B-3-1"),
    S("MT.3.RI.2", "H-3-RI", "Determine the main idea of a text and recount key details.", true, "B-3-2"),
    S("MT.3.RI.3", "H-3-RI", "Describe the relationship between a series of historical events, scientific ideas, or steps.", false, "B-3-2"),
    S("MT.7.W.1", "H-7-W", "Write arguments to support claims with clear reasons and relevant evidence.", true, "B-7-1"),
    S("MT.7.W.4", "H-7-W", "Produce clear and coherent writing appropriate to task, purpose, and audience.", false, "B-7-1"),
    S("MT.7.W.9", "H-7-W", "Draw evidence from literary or informational texts to support analysis and reflection.", false, "B-7-1"),
    S("MT.7.RL.2", "H-7-RL", "Determine a theme of a text and analyze its development over the course of the text.", false),
    S("MT.9-10.W.2", "H-910-W", "Write informative texts to examine and convey complex ideas clearly and accurately.", true, "B-910-1"),
    S("MT.9-10.W.8", "H-910-W", "Gather relevant information from multiple sources and integrate it while avoiding plagiarism.", false, "B-910-1"),
    S("MT.3.NBT.2", "H-3-NBT", "Fluently add and subtract within 1,000 using strategies based on place value.", true, "B-M3-1"),
    S("MT.3.OA.1", "H-3-OA", "Interpret products of whole numbers as representing equal groups.", true, "B-M3-2"),
    S("MT.3.OA.3", "H-3-OA", "Use multiplication and division within 100 to solve word problems.", false, "B-M3-2"),
    S("MT.5.ESS.1", "H-5-ESS", "Support an argument that differences in the apparent brightness of the sun compared to other stars is due to their relative distances.", false),
    S("MT.8.H.2", "H-8-HIST", "Analyze how Montana tribal histories and cultures shaped the region's development.", true, "B-S8-1"),
    // archived previous-cycle standard (Q&A #21)
    S("MT.K.RF.1c (2019 cycle)", "H-K-RFO", "Previous-cycle version of the text-features standard, kept for reference.", false, null, { status: "archived", archivedOn: "2026-08-14" })
  ];

  const bundles = [
    { id: "B-K-1", name: "Bundle K-1 · Print Concepts & Text Features", lead: "MT.K.RFO.1.c" },
    { id: "B-K-2", name: "Bundle K-2 · Phonemic Awareness", lead: "MT.K.RFO.2.b" },
    { id: "B-K-3", name: "Bundle K-3 · Letter Sounds & Phonics", lead: "MT.K.RFO.3.a" },
    { id: "B-3-1", name: "Bundle 3-1 · Decoding & Fluency", lead: "MT.3.RFO.3" },
    { id: "B-3-2", name: "Bundle 3-2 · Main Idea & Text Structure", lead: "MT.3.RI.2" },
    { id: "B-7-1", name: "Bundle 7-1 · Argument Writing Progression", lead: "MT.7.W.1" },
    { id: "B-910-1", name: "Bundle 9-10 · Informative Writing & Research", lead: "MT.9-10.W.2" },
    { id: "B-M3-1", name: "Bundle M3-1 · Place Value Operations", lead: "MT.3.NBT.2" },
    { id: "B-M3-2", name: "Bundle M3-2 · Multiplication Foundations", lead: "MT.3.OA.1" },
    { id: "B-S8-1", name: "Bundle SS8-1 · Montana Tribal Histories", lead: "MT.8.H.2" }
  ];

  let rid = 0;
  const R = (title, type, format, standards, grade, subject, extra) => Object.assign({
    id: "r" + (++rid), title, type, format, standards, grade, subject,
    district: "MECC Consortium (shared)",
    description: "",
    tags: [],
    updated: "2026-11-20",
    versions: []
  }, extra || {});

  const resources = [
    R("Proficiency Scale · Locating Essential Text Features of a Book", "Proficiency Scale", "Google Doc", ["MT.K.RFO.1.c"], "K", "ELA", { description: "Four-level proficiency scale (Emerging to Above Proficient) with evidence-of-mastery checklists, modeled on the MECC sample shared with the RFP.", tags: ["proficiency","print concepts"], updated: "2026-12-02", versions: [["v3","2026-12-02","Added Above Proficient evidence checklist"],["v2","2026-10-18","Aligned wording to 2027 priority list"],["v1","2026-05-06","Initial consortium draft"]] }),
    R("Assessment 1 · Book Cover and Title Page", "Assessment", "PDF", ["MT.K.RFO.1.c","MT.K.RFO.1.a"], "K", "ELA", { description: "Teacher-administered assessment asking students to identify the cover, title page, and author.", tags: ["assessment","Q1"], versions: [["v2","2026-11-20","Clarified scoring notes"],["v1","2026-09-12","Initial upload"]] }),
    R("Assessment 2 · Parts of a Sentence", "Assessment", "PDF", ["MT.K.RFO.1.b"], "K", "ELA", { description: "Quick check on capital letters, spacing, and end punctuation.", tags: ["assessment","Q2"] }),
    R("Assessment 3 · Page-by-Page Directionality", "Assessment", "Word", ["MT.K.RFO.1.a"], "K", "ELA", { description: "Observation checklist for left-to-right and top-to-bottom tracking.", tags: ["assessment","Q3"] }),
    R("Kindergarten ELA Pacing Guide (2027)", "Pacing Guide", "Google Sheet", ["MT.K.RFO.1.c","MT.K.RFO.2.b","MT.K.RFO.3.a","MT.K.RFO.3.c"], "K", "ELA", { description: "Quarter-by-quarter pacing for Kindergarten priority standards with MAST testlet planning notes.", tags: ["pacing","quarters","MAST"], updated: "2026-12-10" }),
    R("Kindergarten ELA Year-Long Context Map", "Context Map", "PDF", ["MT.K.RFO.1.c","MT.K.RFO.2.b"], "K", "ELA", { description: "Year-long map connecting priority bundles to units and instructional time.", tags: ["context map"] }),
    R("Teacher Assessment · MT.K.RFO.3.a Consonant Letter Names and Sounds", "Assessment", "PDF", ["MT.K.RFO.3.a"], "K", "ELA", { description: "Two-page teacher recording form with levels 1–4 tasks for consonant names and sounds, modeled on the MECC sample.", tags: ["assessment","letters"], updated: "2026-12-05", versions: [["v2","2026-12-05","Added Level 4 extension project"],["v1","2026-10-01","Initial upload"]] }),
    R("Lesson · Alphabet Card Letter-Sound Routine", "Lesson Plan", "Google Slides", ["MT.K.RFO.3.a"], "K", "ELA", { description: "Ten-minute daily routine using visual alphabet cards to practice consonant names and sounds.", tags: ["routine","phonics"] }),
    R("Phonics Unit Map · Short Vowels", "Unit Map", "Word", ["MT.K.RFO.3.c"], "K", "ELA", { description: "Three-week unit map sequencing short vowel phoneme-grapheme instruction.", tags: ["unit","vowels"] }),
    R("Blending Slide Deck · CVC Words", "Lesson Plan", "PowerPoint", ["MT.K.RFO.2.b","MT.K.RFO.2.a"], "K", "ELA", { description: "Oral blending and segmenting practice slides with picture supports.", tags: ["phonemic awareness"] }),
    R("Picture Cards · CVC Blending (image set)", "Lesson Plan", "Image", ["MT.K.RFO.2.b"], "K", "ELA", { description: "Printable picture cards for blending practice.", tags: ["cards"] }),
    R("Narrative Writing Mini-Lesson · Draw, Dictate, Write", "Lesson Plan", "Google Doc", ["MT.K.W.3"], "K", "ELA", { description: "Mini-lesson sequence for narrating a single event.", tags: ["writing"] }),
    R("Read-Aloud Question Prompts · Key Details", "Lesson Plan", "PDF", ["MT.K.RL.1"], "K", "ELA", { description: "Prompt bank for asking and answering questions during read-alouds.", tags: ["read-aloud"] }),
    R("District A Kindergarten Literacy Block Schedule", "Pacing Guide", "Excel", ["MT.K.RFO.3.a"], "K", "ELA", { district: "Sample District A", description: "District-adapted literacy block schedule shared with MECC.", tags: ["district","schedule"] }),
    R("Archived Proficiency Scale · 2019 Text Features", "Proficiency Scale", "PDF", ["MT.K.RF.1c (2019 cycle)"], "K", "ELA", { description: "Previous-cycle scale kept for reference with the archived standard.", tags: ["archived"], updated: "2026-08-14" }),

    R("Grade 3 Fluency Passages · Accuracy Tracking", "Assessment", "PDF", ["MT.3.RFO.4"], "3", "ELA", { description: "Grade-level passages with accuracy and rate tracking sheets.", tags: ["fluency"] }),
    R("Multisyllabic Decoding Lesson Series", "Lesson Plan", "Google Slides", ["MT.3.RFO.3"], "3", "ELA", { description: "Explicit instruction slides for syllable types and affixes.", tags: ["phonics","decoding"] }),
    R("Grade 3 ELA Unit Map · Informational Text", "Unit Map", "Word", ["MT.3.RI.2","MT.3.RI.3"], "3", "ELA", { description: "Unit map for main idea and text relationships.", tags: ["unit"] }),
    R("Main Idea Proficiency Scale · Grade 3", "Proficiency Scale", "Google Doc", ["MT.3.RI.2"], "3", "ELA", { description: "Proficiency scale with student-friendly 'I can' statements.", tags: ["proficiency"] }),
    R("Grade 3 Vertical Alignment Notes · Reading", "Vertical Alignment", "PDF", ["MT.3.RFO.3","MT.3.RI.2"], "3", "ELA", { description: "How Grade 2 foundations lead into Grade 3 priority standards and Grade 4 expectations.", tags: ["vertical alignment"] }),

    R("Argument Writing Rubric · Grade 7", "Assessment", "Google Doc", ["MT.7.W.1"], "7", "ELA", { description: "Analytic rubric for claims, reasons, and evidence.", tags: ["rubric","argument"] }),
    R("Claim-Evidence-Reasoning Lesson", "Lesson Plan", "PowerPoint", ["MT.7.W.1","MT.7.W.9"], "7", "ELA", { description: "CER framework lesson with mentor sentences.", tags: ["CER"] }),
    R("Grade 7 Argument Unit Map", "Unit Map", "PDF", ["MT.7.W.1","MT.7.W.4","MT.7.W.9"], "7", "ELA", { description: "Four-week argument writing unit with mentor texts.", tags: ["unit","argument"] }),
    R("Argumentative Writing Proficiency Scale · Grade 7", "Proficiency Scale", "Google Doc", ["MT.7.W.1"], "7", "ELA", { description: "Levels 1–4 descriptors for argument writing.", tags: ["proficiency"], versions: [["v2","2026-11-20","Added level 4 extension"],["v1","2026-09-30","Initial upload"]] }),
    R("Theme Analysis Graphic Organizer", "Template", "Word", ["MT.7.RL.2"], "7", "ELA", { description: "Organizer for tracing theme development.", tags: ["template"] }),
    R("District B Grade 7 Writing Pacing", "Pacing Guide", "Google Sheet", ["MT.7.W.1"], "7", "ELA", { district: "Sample District B", description: "District pacing adaptation for the argument unit.", tags: ["district"] }),
    R("Lesson Video · Modeling Evidence Selection (link)", "Lesson Plan", "Video link", ["MT.7.W.9"], "7", "ELA", { description: "Linked instructional video modeling how to select textual evidence.", tags: ["video"] }),

    R("Informative Writing Unit Map · Grades 9-10", "Unit Map", "Google Doc", ["MT.9-10.W.2"], "9-10", "ELA", { description: "Unit map for informative and explanatory writing.", tags: ["unit"] }),
    R("Research Integration & Citation Lesson", "Lesson Plan", "PDF", ["MT.9-10.W.8"], "9-10", "ELA", { description: "Lesson on integrating sources and avoiding plagiarism.", tags: ["research"] }),
    R("Informative Essay Assessment · Grades 9-10", "Assessment", "Word", ["MT.9-10.W.2","MT.9-10.W.8"], "9-10", "ELA", { description: "On-demand informative essay prompt with scoring guide.", tags: ["assessment"] }),

    R("Place Value Strategy Lesson · Within 1,000", "Lesson Plan", "PDF", ["MT.3.NBT.2"], "3", "MATH", { description: "Lesson using number lines and base-ten models.", tags: ["place value"] }),
    R("Multiplication Array Lesson", "Lesson Plan", "Google Slides", ["MT.3.OA.1"], "3", "MATH", { description: "Building arrays to interpret products.", tags: ["arrays"] }),
    R("Multiplication & Division Word Problems Assessment", "Assessment", "PDF", ["MT.3.OA.3"], "3", "MATH", { description: "Word problem set with scoring guide.", tags: ["assessment"] }),
    R("Grade 3 Math Pacing Guide", "Pacing Guide", "Excel", ["MT.3.NBT.2","MT.3.OA.1","MT.3.OA.3"], "3", "MATH", { description: "Quarter pacing for Grade 3 priority math standards.", tags: ["pacing"] }),

    R("Star Brightness Investigation", "Lesson Plan", "PDF", ["MT.5.ESS.1"], "5", "SCI", { description: "Model-based investigation of apparent brightness and distance.", tags: ["investigation"] }),
    R("Montana Tribal Histories Inquiry Unit", "Unit Map", "Google Doc", ["MT.8.H.2"], "8", "SS", { description: "Inquiry unit outline developed with tribal education resources authorized by SSoM.", tags: ["IEFA","inquiry"] }),
    R("Tribal Histories Primary Source Set", "Lesson Plan", "Web link", ["MT.8.H.2"], "8", "SS", { description: "Linked primary sources for classroom inquiry.", tags: ["primary sources"] })
  ];

  resources.forEach(r => { if (!r.versions.length) r.versions = [["v1", r.updated, "Initial upload"]]; });

  const members = [
    ["Sample Educator 01","Sample District A","Educator","Google","Active","2026-12-18"],
    ["Sample Educator 02","Sample District A","Educator","Google","Active","2026-12-17"],
    ["Sample Educator 03","Sample District B","Educator","Microsoft 365","Active","2026-12-15"],
    ["Sample Educator 04","Sample District B","Educator","Google","Active","2026-12-12"],
    ["Sample Educator 05","Sample District C","District Admin","Google","Active","2026-12-10"],
    ["Sample Educator 06","Sample District C","Educator","Microsoft 365","Invited","—"],
    ["Sample Educator 07","Sample District D","Educator","Google","Active","2026-12-08"],
    ["Sample Educator 08","Sample District D","Educator","Google","Deactivated","2026-11-02"]
  ];

  const audit = [
    ["2026-12-18 09:14","MECC Editor","Replaced file","Teacher Assessment · MT.K.RFO.3.a (v1 archived)"],
    ["2026-12-17 15:42","SSoM System Admin","Added member","Sample Educator 02 · Sample District A"],
    ["2026-12-16 11:05","MECC Editor","Moved standard","MT.K.RFO.2.a → Bundle K-2 · Phonemic Awareness"],
    ["2026-12-15 13:27","MECC Editor","Attached resource","Blending Slide Deck → MT.K.RFO.2.b, MT.K.RFO.2.a"],
    ["2026-12-12 10:03","SSoM System Admin","Archived standard","MT.K.RF.1c (2019 cycle) with 1 resource"],
    ["2026-12-10 16:48","Technical Support","Backup verified","Nightly database + file snapshot restored to staging"]
  ];

  const submissions = [
    { id: "s1", title: "Kindergarten letter-sound warm-up routine", by: "Sample Educator 01 · Sample District A", std: "MT.K.RFO.3.a", status: "Pending", note: "Daily 5-minute routine our team uses." },
    { id: "s2", title: "Grade 7 argument paragraph frame", by: "Sample Educator 04 · Sample District B", std: "MT.7.W.1", status: "Pending", note: "Sentence frames for emerging writers." },
    { id: "s3", title: "Grade 3 fluency partner routine", by: "Sample Educator 07 · Sample District D", std: "MT.3.RFO.4", status: "Held for later", note: "Needs formatting before publishing." }
  ];

  const comments = [
    { res: "Teacher Assessment · MT.K.RFO.3.a Consonant Letter Names and Sounds", by: "Sample Educator 02", text: "The Level 2 threshold note is really helpful for new teachers.", when: "Dec 14, 2026" },
    { res: "Grade 7 Argument Unit Map", by: "Sample Educator 03", text: "Could we add a mentor text list for the evidence lesson?", when: "Dec 11, 2026" }
  ];

  return { GRADES, SUBJECTS, TYPES, DISTRICTS, headings, standards, bundles, resources, members, audit, submissions, comments };
})();
