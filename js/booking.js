(() => {
  "use strict";

  const form = document.querySelector("#inquiry");
  const { category, service, editing, date, time } = form.elements;
  const submit = form.querySelector('[type="submit"]');
  const status = document.querySelector("#form-status");
  const draft = document.querySelector(".draft");
  const recipient = site.contact.email.trim();
  const endpoint = site.formEndpoint.trim();
  const services = [...site.photography, ...site.editing];
  const find = id => services.find(item => item.id === id);

  // Use the same names and quantities in the lists and inquiry.
  function unit(item) {
    if (item.duration) return `${item.duration} minutes`;
    if (item.quantity) return `${item.quantity} photos`;
    return "";
  }

  function description(item) {
    return [item.name, unit(item)].filter(Boolean).join(" – ");
  }

  function renderServices(key) {
    const list = document.getElementById(key);
    for (const item of site[key]) {
      const row = document.createElement("li");
      row.innerHTML = `<a href="#inquiry">
        <span class="service-name"></span>
        <svg class="icon" aria-hidden="true"><use href="#diagonal"/></svg>
      </a>`;
      const link = row.querySelector("a");
      link.dataset.service = item.id;
      const name = link.querySelector(".service-name");
      name.textContent = item.name;
      if (unit(item)) {
        const detail = document.createElement("small");
        detail.textContent = unit(item);
        name.append(" ", detail);
      }
      link.addEventListener("click", () => {
        if (item.category) category.value = item.category;
        updateServices(item.id);
        status.textContent = "";
      });
      list.append(row);

      if (item.includes) {
        const details = document.createElement("details");
        details.innerHTML = "<summary></summary><ul></ul>";
        details.querySelector("summary").textContent = `What’s included in ${item.name.toLowerCase()}?`;
        for (const text of item.includes) {
          const li = document.createElement("li");
          li.textContent = text;
          details.querySelector("ul").append(li);
        }
        document.querySelector(".editing-details").append(details);
      }
    }
  }

  function updateServices(selected) {
    service.replaceChildren(new Option("Choose service", ""));
    for (const [label, items] of [["Photoshoots", site.photography], ["Editing only", site.editing]]) {
      const group = document.createElement("optgroup");
      group.label = label;
      for (const item of items) {
        if (item.category && category.value && item.category !== category.value) continue;
        group.append(new Option(description(item), item.id));
      }
      service.append(group);
    }
    service.value = selected;
    if (!service.value) service.value = "";
    updateAddOn();
  }

  function updateAddOn() {
    const editingOnly = site.editing.includes(find(service.value));
    editing.disabled = editingOnly;
    editing.closest("label").hidden = editingOnly;
    service.closest("label").classList.toggle("wide", editingOnly);
    if (editingOnly) editing.value = "";
  }

  renderServices("photography");
  renderServices("editing");
  editing.add(new Option("No editing", ""));
  for (const item of site.editing) editing.add(new Option(description(item), item.id));
  category.addEventListener("change", () => updateServices(service.value));
  service.addEventListener("change", () => {
    const selected = find(service.value);
    if (selected?.category && !category.value) {
      category.value = selected.category;
      updateServices(selected.id);
    } else {
      updateAddOn();
    }
  });
  updateServices("");

  // These limits only exclude past times. They never promise an open slot.
  const clock = new Intl.DateTimeFormat("en", {
    timeZone: site.timeZone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
  });
  function refreshLimits() {
    const parts = Object.fromEntries(clock.formatToParts().map(part => [part.type, part.value]));
    date.min = `${parts.year}-${parts.month}-${parts.day}`;
    time.min = date.value === date.min ? `${parts.hour}:${parts.minute}` : "";
  }
  date.addEventListener("input", refreshLimits);
  form.addEventListener("focusin", refreshLimits);
  refreshLimits();

  function inquiryData() {
    const values = Object.fromEntries(new FormData(form));
    values.service = description(find(service.value));
    if (editing.value) values.editing = description(find(editing.value));
    if (time.value) values.time += " (Bucharest)";
    return values;
  }

  function review(data) {
    const labels = {
      name: "Full name", email: "Email", phone: "Phone", category: "Photography category",
      service: "Requested service", editing: "Add photo editing", date: "Preferred date",
      time: "Preferred time", location: "Photography location", message: "Additional information"
    };
    const body = Object.entries(data).filter(([, value]) => value.trim())
      .map(([key, value]) => `${labels[key]}: ${value.trim()}`).join("\r\n");
    const subject = `Mico Photography — ${data.category} inquiry`;
    const instructions = recipient
      ? `Send this draft to ${recipient} from your email app.`
      : "The booking email is pending. Add a recipient in your email app or copy the text.";
    document.querySelector("#draft-info").textContent = "Nothing has been sent yet. " + instructions;
    draft.querySelector("textarea").value = body;
    document.querySelector("#compose").href =
      `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.querySelector("#copy-status").textContent = "";
    draft.showModal();
  }

  draft.querySelector(".dismiss").addEventListener("click", () => draft.close());
  document.querySelector("#copy").addEventListener("click", async () => {
    const text = draft.querySelector("textarea");
    const notice = document.querySelector("#copy-status");
    try {
      await navigator.clipboard.writeText(text.value);
      notice.textContent = "Inquiry copied.";
    } catch {
      text.select();
      notice.textContent = "Text selected. Use your device’s Copy command.";
    }
  });

  async function send(data) {
    const controls = Array.from(form.elements).filter(field => !field.disabled);
    controls.forEach(field => { field.disabled = true; });
    status.dataset.state = "pending";
    status.textContent = "Sending inquiry…";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(data), signal: controller.signal, redirect: "error"
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error("Unconfirmed submission");
      form.reset();
      status.dataset.state = "success";
      status.textContent = "Inquiry received. Your booking still needs to be confirmed.";
    } catch {
      status.dataset.state = "error";
      status.textContent = "Delivery couldn’t be confirmed. Your details are still here. Please try again or contact me directly.";
    } finally {
      clearTimeout(timer);
      controls.forEach(field => { field.disabled = false; });
      updateServices(service.value);
      refreshLimits();
    }
  }

  form.addEventListener("input", () => { status.textContent = ""; });
  form.addEventListener("submit", event => {
    event.preventDefault();
    refreshLimits();
    if (submit.disabled || !form.reportValidity()) return;
    if (endpoint) send(inquiryData());
    else review(inquiryData());
  });

  if (endpoint) submit.querySelector("span").textContent = "Send inquiry";
  document.querySelector("#submission-info").textContent = endpoint
    ? "This form sends your inquiry through Formspree."
    : recipient ? "Review the draft and send it from your email app."
                : "Booking email pending. You can prepare a draft and add the recipient later.";
  submit.disabled = false;
})();
