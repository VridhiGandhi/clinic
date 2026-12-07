const form = document.getElementById("booking-form");
const notice = document.getElementById("booking-notice");

function slotOptions() {
  const slots = [
    "10:00 AM",
    "10:30 AM",
    "11:00 AM",
    "11:30 AM",
    "12:00 PM",
    "12:30 PM",
    "06:00 PM",
    "06:30 PM",
    "07:00 PM",
    "07:30 PM",
    "08:00 PM",
    "08:30 PM",
  ];
  const select = document.getElementById("slot");
  slots.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    select.appendChild(opt);
  });
}

function minDate() {
  const date = document.getElementById("date");
  const today = new Date().toISOString().split("T")[0];
  date.min = today;
}

function doctorContact(doctor) {
  if (doctor.includes("Mona")) {
    return { phone: "919867510576", email: "doctormonagandhi@gmail.com" };
  }
  return { phone: "919869999178", email: "doctorhiteshgandhi@gmail.com" };
}

if (form) {
  slotOptions();
  minDate();

  const params = new URLSearchParams(location.search);
  if (params.get("doctor")) {
    form.doctor.value = params.get("doctor");
  }
  if (params.get("clinic")) {
    form.clinic.value = params.get("clinic");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const contact = doctorContact(data.doctor);
    const message = [
      "New appointment request — Gandhi Clinic",
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email || "-"}`,
      `Doctor: ${data.doctor}`,
      `Clinic: ${data.clinic}`,
      `Date: ${data.date}`,
      `Time: ${data.slot}`,
      `Reason: ${data.reason || "-"}`,
    ].join("\n");

    const bookings = JSON.parse(localStorage.getItem("gandhi-bookings") || "[]");
    bookings.push({ ...data, createdAt: new Date().toISOString() });
    localStorage.setItem("gandhi-bookings", JSON.stringify(bookings));

    notice.textContent =
      "Request saved. WhatsApp will open so you can send it to the clinic. You can also call if you prefer.";
    notice.classList.add("show");

    const wa = `https://wa.me/${contact.phone}?text=${encodeURIComponent(message)}`;
    window.open(wa, "_blank");

    const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(
      "Appointment request — Gandhi Clinic"
    )}&body=${encodeURIComponent(message)}`;
    setTimeout(() => {
      window.location.href = mailto;
    }, 600);

    form.reset();
    minDate();
  });
}
