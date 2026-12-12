// ===== Elements =====
var fullName = document.getElementById("fullName");
var phoneNumber = document.getElementById("phoneNumber");
var emailAddress = document.getElementById("emailAddress");
var address = document.getElementById("address");
var group = document.getElementById("group");
var notes = document.getElementById("notes");
var isFavorite = document.getElementById("isFavorite");
var isEmergency = document.getElementById("isEmergency");
var photoInput = document.getElementById("photoInput");
var photoPreview = document.getElementById("photoPreview");
var searchInput = document.getElementById("searchInput");
var saveBtn = document.getElementById("saveContactBtn");
var updateBtn = document.getElementById("updateContactBtn");
var modalTitle = document.getElementById("addContactModalLabel");
var modalEl = document.getElementById("addContactModal");
var modal = bootstrap.Modal.getOrCreateInstance(modalEl);

var contacts = JSON.parse(localStorage.getItem("contacts")) || [];
var editIndex = -1;
var currentPhoto = "";
var avatarColors = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6"];

// ===== Validation =====
var rules = {
  fullName: { regex: /^[\p{L} ]{2,50}$/u, msg: "Name should be 2-50 letters (letters and spaces only)." },
  phoneNumber: { regex: /^(\+2|002)?01[0125]\d{8}$/, msg: "Enter a valid Egyptian phone number, e.g. 01012345678." },
  emailAddress: { regex: /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/, msg: "Enter a valid email, e.g. name@example.com." },
};

function validate(input) {
  var value = input.value.trim();
  // Email is optional: empty is fine
  var ok = (input.id === "emailAddress" && value === "") || rules[input.id].regex.test(value);
  input.classList.toggle("is-invalid", !ok);
  input.classList.toggle("is-valid", ok && value !== "");
  return ok;
}

[fullName, phoneNumber, emailAddress].forEach(function (input) {
  input.addEventListener("input", function () { validate(input); });
});

function validateForm() {
  var inputs = [fullName, phoneNumber, emailAddress];
  for (var i = 0; i < inputs.length; i++) {
    if (!validate(inputs[i])) {
      Swal.fire({ icon: "error", title: "Invalid data", text: rules[inputs[i].id].msg });
      return false;
    }
  }
  var phone = phoneNumber.value.trim();
  for (var j = 0; j < contacts.length; j++) {
    if (j !== editIndex && contacts[j].phone === phone) {
      Swal.fire({ icon: "error", title: "Duplicate phone", text: "A contact with this phone number already exists (" + contacts[j].name + ")." });
      return false;
    }
  }
  return true;
}

// ===== Helpers =====
function save() {
  localStorage.setItem("contacts", JSON.stringify(contacts));
}

// Escape user text before putting it in innerHTML
function esc(text) {
  var div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function initials(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join("");
}

function avatarHtml(c, cls) {
  var color = avatarColors[c.name.length % avatarColors.length];
  var inner = c.photo ? '<img src="' + c.photo + '" alt="' + esc(c.name) + '">' : esc(initials(c.name));
  return '<div class="' + cls + '" style="background:' + color + '">' + inner + "</div>";
}

function readForm() {
  return {
    name: fullName.value.trim(),
    phone: phoneNumber.value.trim(),
    email: emailAddress.value.trim(),
    address: address.value.trim(),
    group: group.value,
    notes: notes.value.trim(),
    favorite: isFavorite.checked,
    emergency: isEmergency.checked,
    photo: currentPhoto,
  };
}

function clearForm() {
  document.getElementById("contactForm").reset();
  [fullName, phoneNumber, emailAddress].forEach(function (i) { i.classList.remove("is-valid", "is-invalid"); });
  currentPhoto = "";
  photoPreview.innerHTML = '<i class="fas fa-user"></i>';
  editIndex = -1;
  modalTitle.textContent = "Add New Contact";
  saveBtn.classList.remove("d-none");
  updateBtn.classList.add("d-none");
}

// ===== Photo =====
photoInput.addEventListener("change", function () {
  var file = photoInput.files[0];
  if (!file) return;
  // shortcut: photo stored as data URL in localStorage (~5MB total), fine for a few small images
  if (file.size > 500 * 1024) {
    Swal.fire({ icon: "warning", title: "Image too large", text: "Please choose an image under 500KB." });
    photoInput.value = "";
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    currentPhoto = reader.result;
    photoPreview.innerHTML = '<img src="' + currentPhoto + '" alt="Preview">';
  };
  reader.readAsDataURL(file);
});

// ===== CRUD =====
saveBtn.addEventListener("click", function () {
  if (!validateForm()) return;
  contacts.push(readForm());
  save();
  display();
  modal.hide();
  Swal.fire({ icon: "success", title: "Added!", text: "Contact has been added successfully.", timer: 1500, showConfirmButton: false });
});

function editContact(index) {
  var c = contacts[index];
  clearForm();
  editIndex = index;
  fullName.value = c.name;
  phoneNumber.value = c.phone;
  emailAddress.value = c.email;
  address.value = c.address;
  group.value = c.group;
  notes.value = c.notes;
  isFavorite.checked = c.favorite;
  isEmergency.checked = c.emergency;
  currentPhoto = c.photo || "";
  if (currentPhoto) photoPreview.innerHTML = '<img src="' + currentPhoto + '" alt="Preview">';
  modalTitle.textContent = "Edit Contact";
  saveBtn.classList.add("d-none");
  updateBtn.classList.remove("d-none");
  modal.show();
}

updateBtn.addEventListener("click", function () {
  if (!validateForm()) return;
  contacts[editIndex] = readForm();
  save();
  display();
  modal.hide();
  Swal.fire({ icon: "success", title: "Updated!", text: "Contact has been updated successfully.", timer: 1500, showConfirmButton: false });
});

function deleteContact(index) {
  Swal.fire({
    title: "Delete Contact?",
    text: "Are you sure you want to delete " + contacts[index].name + "? This action cannot be undone.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    confirmButtonText: "Yes, delete it!",
  }).then(function (result) {
    if (!result.isConfirmed) return;
    contacts.splice(index, 1);
    save();
    display();
    Swal.fire({ icon: "success", title: "Deleted!", text: "Contact has been deleted.", timer: 1500, showConfirmButton: false });
  });
}

function toggleFavorite(index) {
  contacts[index].favorite = !contacts[index].favorite;
  save();
  display();
}

function toggleEmergency(index) {
  contacts[index].emergency = !contacts[index].emergency;
  save();
  display();
}

// Reset the form whenever the modal closes (add or edit)
modalEl.addEventListener("hidden.bs.modal", clearForm);

// ===== Display =====
function display() {
  var term = searchInput.value.trim().toLowerCase();
  var cards = "";
  var favs = "";
  var emerg = "";
  var favCount = 0;
  var emergCount = 0;

  for (var i = 0; i < contacts.length; i++) {
    var c = contacts[i];
    if (c.favorite) {
      favCount++;
      favs += sidebarCard(c, "favorites-call");
    }
    if (c.emergency) {
      emergCount++;
      emerg += sidebarCard(c, "emergency-call");
    }

    var match = c.name.toLowerCase().includes(term) || c.phone.includes(term) || c.email.toLowerCase().includes(term);
    if (match) cards += contactCard(c, i);
  }

  document.getElementById("rowData").innerHTML = cards ||
    '<div class="col-12"><div class="empty-state"><i class="fas fa-address-book fa-2x mb-2 d-block"></i>' +
    (contacts.length ? "No contacts match your search" : 'No contacts found. Click "Add Contact" to get started') +
    "</div></div>";
  document.getElementById("favoritesList").innerHTML = favs || '<div class="empty-state">No favorites yet</div>';
  document.getElementById("emergencyList").innerHTML = emerg || '<div class="empty-state">No emergency contacts</div>';
  document.getElementById("totalContacts").textContent = contacts.length;
  document.getElementById("contactsCount").textContent = contacts.length;
  document.getElementById("favoritesCount").textContent = favCount;
  document.getElementById("emergencyCount").textContent = emergCount;
}

function contactCard(c, i) {
  var details =
    '<div class="contact-detail phone"><i class="fas fa-phone"></i><span>' + esc(c.phone) + "</span></div>" +
    (c.email ? '<div class="contact-detail email"><i class="fas fa-envelope"></i><span>' + esc(c.email) + "</span></div>" : "") +
    (c.address ? '<div class="contact-detail address"><i class="fas fa-map-marker-alt"></i><span>' + esc(c.address) + "</span></div>" : "");

  var tags =
    (c.group ? '<span class="tag ' + c.group + '">' + c.group[0].toUpperCase() + c.group.slice(1) + "</span>" : "") +
    (c.emergency ? '<span class="tag emergency"><i class="fas fa-heartbeat"></i> Emergency</span>' : "");

  var avatarCls = "contact-avatar" + (c.favorite ? " favorite" : "") + (c.emergency ? " emergency" : "");

  return (
    '<div class="col-md-6"><div class="contact-card">' +
    '<div class="contact-header">' + avatarHtml(c, avatarCls) +
    '<div class="contact-info"><h4>' + esc(c.name) + "</h4></div></div>" +
    '<div class="contact-details">' + details + "</div>" +
    '<div class="contact-tags">' + tags + "</div>" +
    '<div class="contact-actions">' +
    '<a class="contact-action call" title="Call" href="tel:' + encodeURIComponent(c.phone) + '"><i class="fas fa-phone"></i></a>' +
    (c.email ? '<a class="contact-action email" title="Email" href="mailto:' + esc(c.email) + '"><i class="fas fa-envelope"></i></a>' : "") +
    '<button class="contact-action favorite' + (c.favorite ? " active" : "") + '" title="Favorite" onclick="toggleFavorite(' + i + ')"><i class="' + (c.favorite ? "fas" : "far") + ' fa-star"></i></button>' +
    '<button class="contact-action emergency' + (c.emergency ? " active" : "") + '" title="Emergency" onclick="toggleEmergency(' + i + ')"><i class="' + (c.emergency ? "fas" : "far") + ' fa-heart"></i></button>' +
    '<button class="contact-action" title="Edit" onclick="editContact(' + i + ')"><i class="fas fa-edit"></i></button>' +
    '<button class="contact-action delete" title="Delete" onclick="deleteContact(' + i + ')"><i class="fas fa-trash"></i></button>' +
    "</div></div></div>"
  );
}

function sidebarCard(c, btnCls) {
  return (
    '<div class="sidebar-contact-card">' + avatarHtml(c, "sidebar-contact-avatar") +
    '<div class="sidebar-contact-info"><h5>' + esc(c.name) + "</h5><p>" + esc(c.phone) + "</p></div>" +
    '<a class="sidebar-call-btn ' + btnCls + '" title="Call" href="tel:' + encodeURIComponent(c.phone) + '"><i class="fas fa-phone"></i></a>' +
    "</div>"
  );
}

searchInput.addEventListener("input", display);
display();
