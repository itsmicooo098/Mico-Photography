"use strict";
(() => {
  const { location, email } = site.contact;
  const handle = site.contact.instagram.trim().replace(/^@/, "");
  const contacts = {
    email: { label: email.trim(), href: "mailto:" + email.trim() },
    instagram: { label: handle && "@" + handle, href: "https://www.instagram.com/" + encodeURIComponent(handle) + "/" }
  };
  document.querySelectorAll("[data-contact]").forEach(node => {
    const key = node.dataset.contact;
    if (key === "location") {
      node.textContent = location;
      return;
    }
    const contact = contacts[key];
    if (!contact.label) {
      node.textContent = key === "instagram" ? "[@username]" : "[Email address]";
      node.classList.add("placeholder");
      return;
    }
    const link = document.createElement("a");
    link.href = contact.href;
    link.textContent = key === "instagram" && node.closest("footer") ? "Instagram" : contact.label;
    node.replaceChildren(link);
  });

  // Keep the search profile consistent with the public contact information.
  if (document.querySelector("#contact")) {
    const profile = document.createElement("script");
    profile.type = "application/ld+json";
    profile.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Mico",
      brand: { "@type": "Brand", name: "Mico Photography", logo: document.querySelector(".brand img")?.src },
      jobTitle: "Portrait and automotive photographer",
      workLocation: { "@type": "Place", name: location },
      email: contacts.email.label || undefined,
      sameAs: handle ? contacts.instagram.href : undefined
    });
    document.head.append(profile);
  }
})();
