/* Edit the site here. Leave personal details blank to keep their placeholders. */
const site = {
  contact: {
    email: "micophotographyro@gmail.com",      // Sets the recipient for email inquiries.
    instagram: "micophotography098",  // Handle, with or without the @ sign.
    location: "Bucharest, Romania"
  },
  // Optional. Use a public Formspree endpoint to accept inquiries directly.
  // Leave this empty to use email drafts without any third-party form service.
  formEndpoint: "",

  timeZone: "Europe/Bucharest",

  photography: [
    { id: "portrait30", name: "Portrait photoshoot", category: "Portraits", duration: 30 },
    { id: "portrait60", name: "Portrait photoshoot", category: "Portraits", duration: 60 },
    { id: "auto30", name: "Automotive photoshoot", category: "Automotive", duration: 30 },
    { id: "auto60", name: "Automotive photoshoot", category: "Automotive", duration: 60 },
    { id: "custom", name: "Custom photoshoot" }
  ],
  editing: [
    { id: "basic", name: "Basic photo editing",
      includes: ["Exposure correction", "Color correction", "Contrast adjustments", "Cropping", "General image enhancement"] },
    { id: "advanced", name: "Advanced photo editing",
      includes: ["Detailed retouching", "Skin retouching", "Advanced color grading", "Minor unwanted object removal", "Individual image adjustments"] },
    { id: "package", name: "Editing package", quantity: 10 }
  ],

  // Files live in assets/images. Use a file name such as "my-photo.jpg", or
  // a base name for a pair of optimized WebPs (name.webp and name-800.webp).
  // Set the optional position to control the crop in the grid.
  photos: [
    { file: "sunlit-blazer", category: "Portraits", position: "50% 44%",
      alt: "A woman with long auburn hair in a black blazer stands beside a sunlit stone column" },
    { file: "christmas-stage", category: "All", position: "38% 55%",
      alt: "Santa waves to the audience as children perform on a stage framed by red curtains" },
    { file: "stone-profile", category: "Portraits", position: "53% 42%",
      alt: "A young man in black looks to the right with his hands behind his neck against a pale stone facade" },
    { file: "red-porsche", category: "Automotive", position: "50% 49%",
      alt: "Showroom lights reflected in the red bodywork above the rear wheel of a Porsche" },
    { file: "river-dog", category: "Portraits", position: "50% 73%",
      alt: "A white dog with ears lifted wades toward the camera in a sunlit river" },
    { file: "bmw-profile", category: "Automotive", position: "50% 74%",
      alt: "A burgundy BMW SUV parked at an angle in front of modern office buildings" },
    { file: "bucharest-drift", category: "Automotive", position: "50% 7%",
      alt: "A red BMW trails tire smoke beneath the tower of the House of the Free Press in Bucharest" },
    { file: "long-shadows", category: "Automotive", position: "50% 81%",
      alt: "Sunlight filters through bare branches above a dark pickup truck in the woods" },
    { file: "patrol", category: "Automotive", position: "50% 76%",
      alt: "A Romanian police car on a tree-lined avenue with an officer standing by the open door" },
    { file: "forest-trail", category: "Automotive", position: "50% 62%",
      alt: "A Mitsubishi climbing through a muddy rut on a forest trail covered in fallen leaves" },
    { file: "woodland-pajero", category: "Automotive", position: "50% 83%",
      alt: "Low rear view of a green Mitsubishi Pajero climbing a leaf-covered slope through the trees" },
    { file: "burgundy", category: "Automotive", position: "43% 66%",
      alt: "Bright white running lights and reflections on the burgundy hood of a BMW" }
  ],

  // Slideshow only. The first entry is the cover. Frame width controls the desktop layout.
  featured: [
    { file: "colonnade-v2", frameWidth: "62%", position: "50% 42%", mobile: "50% 48%", zoom: 1.32,
      alt: "A woman in a dark plaid coat looks into the lens beside sunlit stone columns" },
    { file: "showroom", frameWidth: "62%", position: "50% 81%", mobile: "50% 90%",
      alt: "A striped Ferrari beside orange and green sports cars under geometric showroom lights" },
    { file: "city-light", frameWidth: "58%", position: "48% 32%", mobile: "50% 40%",
      alt: "A woman in a navy blazer by wrought iron gates, backlit by the late afternoon sun" },
    { file: "last-light", frameWidth: "55%", position: "50% 94%", mobile: "50% 100%",
      alt: "A Mitsubishi Pajero silhouetted on a hill against the gold of the setting sun" }
  ],
  aboutImage: { file: "window-reflection", width: 2000, alt: "A photographer holding a camera to his eye, reflected in a car window" }
};
