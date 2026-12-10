window.CLINIC_STAFF_PHONES = ["9869999178", "9867510576", "9082391198"];

window.clinicPhone10 = function (raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
};

window.isClinicStaff = function () {
  const u = window.gandhiUser || {};
  const fromProfile = window.clinicPhone10(u.phone);
  const fromEmail = window.clinicPhone10((window.gandhiAuth && window.gandhiAuth.auth.currentUser && window.gandhiAuth.auth.currentUser.email) || "");
  return window.CLINIC_STAFF_PHONES.includes(fromProfile) || window.CLINIC_STAFF_PHONES.includes(fromEmail);
};
