package taskflow;

import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    enum Status { TODO, ACTIVE, DONE }
    record Task(long id, String title, Status status, LocalDate dueDate) {}

    private final JdbcTemplate db;

    public TaskController(JdbcTemplate db) {
        this.db = db;
    }

    private void validate(Task task) {
        if (task.title() == null || task.title().isBlank() ||
            task.title().length() > 120 || task.status() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }

    @GetMapping
    public List<Task> list() {
        return db.query("SELECT * FROM tasks ORDER BY due_date NULLS LAST, id", (rs, i) ->
            new Task(rs.getLong("id"), rs.getString("title"),
                Status.valueOf(rs.getString("status")), rs.getObject("due_date", LocalDate.class)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@RequestBody Task task) {
        validate(task);
        db.update("INSERT INTO tasks(title,status,due_date) VALUES(?,?,?)",
            task.title().strip(), task.status().name(), task.dueDate());
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@PathVariable long id, @RequestBody Task task) {
        validate(task);
        int count = db.update("UPDATE tasks SET title=?,status=?,due_date=? WHERE id=?",
            task.title().strip(), task.status().name(), task.dueDate(), id);
        if (count == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        if (db.update("DELETE FROM tasks WHERE id=?", id) == 0)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
