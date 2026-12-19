# Manual Test Cases

Start the app with `php -S 127.0.0.1:8000`, open `http://127.0.0.1:8000/index.php`, and set the current user as instructed in each case. Use a date at least one day in the future when creating sessions.

## 1. Reject missing required input

1. Set the current user to `Alice` and open **Propose**.
2. Leave the form empty and submit.
3. **Expected:** The session is not created; required-field messages appear and the page does not reload.

## 2. Create and successfully update a session

1. As `Alice`, create a session with valid values and a future date.
2. In **Browse**, choose **Edit**, change the location, and submit.
3. **Expected:** A success message appears, the updated location is shown, and the session remains in Alice's schedule.

## 3. Reject an edit/delete by a non-organizer

1. While signed in as `Alice`, open the browser developer console and save the ID of her session:

   ```js
   const ownedId = Number(document.querySelector('#session-cards [data-action="edit"]').dataset.id);
   ```

2. Change the current user to `Bob` and move focus away from the name field.
3. In the console, attempt to delete Alice's session:

   ```js
   const csrf = document.querySelector('meta[name="csrf-token"]').content;
   await fetch('api/sessions.php', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf },
     body: JSON.stringify({ action: 'delete', id: ownedId })
   }).then(response => response.status);
   ```

4. **Expected:** The response status is `403`; Alice's session still exists.

## 4. Reject joining the same session twice

1. As `Bob`, join Alice's session once from **Browse**.
2. In the browser console, repeat a `join` request for the same `ownedId`, using the CSRF token as in case 3 and `JSON.stringify({ action: 'join', id: ownedId })` as the body.
3. **Expected:** The response is an error and Bob is listed only once as an attendee.

