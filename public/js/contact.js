const contactForm = document.getElementById("contactForm");
const contactButton = document.getElementById("contactButton");
const toast = document.getElementById("toast");

document.addEventListener("DOMContentLoaded", () => {
  setYear();
  bindContactForm();
});

function bindContactForm() {
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = Object.fromEntries(new FormData(contactForm).entries());
    setSubmitting(true, "Sending...");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send the message right now.");
      }

      contactForm.reset();
      showToast("Message sent successfully.");
    } catch (error) {
      showToast(error.message);
    } finally {
      setSubmitting(false, "Send Message");
    }
  });
}

function setSubmitting(isSubmitting, label) {
  contactButton.disabled = isSubmitting;
  contactButton.textContent = label;
}

function setYear() {
  const year = new Date().getFullYear();
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = year;
  });
}

let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}
