const find = selector => document.querySelector(selector);
const titleInput = find("#title");
const dateInput = find("#date");
const filter = find("#filter");
const labels = {TODO: "To do", ACTIVE: "In progress", DONE: "Done"};
const search = document.createElement('input');
search.type = 'search';
search.placeholder = 'Search by title';
search.setAttribute('aria-label', 'Search by title');
search.oninput = render;
const sort = document.createElement('select');
sort.setAttribute('aria-label', 'Sort tasks');
sort.add(new Option('Due date', 'due'));
sort.add(new Option('Title A–Z', 'title'));
sort.add(new Option('Newest first', 'newest'));
sort.onchange = render;
filter.after(search, sort);

let tasks = [];
let editing = null;

for (const [value, label] of Object.entries(labels)) {
    filter.add(new Option(label, value));
}

function resetForm() {
    editing = null;
    find("form").reset();
    find("#save").textContent = "+ Add task";
    find("#cancel").hidden = true;
}

async function request(path = "", method = "GET", data) {
    find("p").textContent = "";
    try {
        const response = await fetch("/api/tasks" + path, {
            method,
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Request failed (" + response.status + ")");
        if (method === "GET") {
            tasks = await response.json();
            render();
        } else {
            if (editing && path === "/" + editing.id) resetForm();
            if (method === "POST") {
                resetForm();
                filter.value = "";
                search.value = "";
            }
            await request();
        }
    } catch (error) {
        find("p").textContent = error.message + ". Refresh and try again.";
        render();
    }
}

function render() {
    const section = find("section");
    section.replaceChildren();
    const done = tasks.filter(task => task.status === "DONE").length;
    find("#summary").textContent = done + " of " + tasks.length + " completed";
    const query = search.value.trim().toLowerCase();
    const visible = tasks.filter(task => task.title.toLowerCase().includes(query));
    if (sort.value === 'title') visible.sort((a, b) => a.title.localeCompare(b.title));
    if (sort.value === 'newest') visible.sort((a, b) => b.id - a.id);
    for (const task of visible) {
        if (filter.value && filter.value !== task.status) continue;
        const card = document.createElement("article");
        card.className = task.status;
        card.innerHTML = '<time></time><h3></h3><footer><select aria-label="Status"></select><button>Edit</button><button>Delete</button></footer>';
        card.querySelector("h3").textContent = task.title;
        card.querySelector("time").textContent = task.dueDate ? "Due " + task.dueDate : "No due date";
        const status = card.querySelector("select");
        for (const [value, label] of Object.entries(labels)) {
            status.add(new Option(label, value));
        }
        status.value = task.status;
        status.onchange = () => request("/" + task.id, "PUT", {...task, status: status.value});
        const [edit, remove] = card.querySelectorAll("button");
        edit.onclick = () => {
            editing = task;
            titleInput.value = task.title;
            dateInput.value = task.dueDate || "";
            find("#save").textContent = "Save changes";
            find("#cancel").hidden = false;
            titleInput.focus();
        };
        remove.onclick = () => {
            if (confirm("Delete this task?")) request("/" + task.id, "DELETE");
        };
        section.append(card);
    }
    if (!section.children.length) section.textContent = filter.value || query ? "No matching tasks." : "Add your first task above.";
}

find("form").onsubmit = async event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (!title) return titleInput.focus();
    const data = {title, dueDate: dateInput.value || null, status: editing?.status || "TODO"};
    find("#save").disabled = true;
    await request(editing ? "/" + editing.id : "", editing ? "PUT" : "POST", data);
    find("#save").disabled = false;
};
filter.onchange = render;
find("#cancel").onclick = resetForm;
request();
