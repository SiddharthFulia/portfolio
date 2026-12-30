// Reference lists about tools: git, Vim and SQL. what you want|how|a word more.
// A line with ! in front throws something away.
const read = (text) => { let group = ""; return text.trim().split("\n").flatMap((l) => { if (l.startsWith("# ")) { group = l.slice(2); return []; } const danger = l.startsWith("!"), [name, code, about] = l.replace(/^!/, "").split("|"); return [{ code: code.replaceAll("¦", "|"), name, about, danger, group }]; }); };

export const GIT = read(`# Start
Copy a project|git clone https://example.com/tea.git|Into a new folder with its name
Copy only the newest state|git clone --depth 1 https://example.com/tea.git|Fast for large ones
Begin in this folder|git init|
Say who you are|git config --global user.name "Ada Example"|The same with user.email
# Save
What has changed|git status|With -s it is short
See the changes|git diff|--staged for those that are already chosen
Choose files|git add shop.js cart.js|git add . takes everything here
Choose single parts|git add -p|Asks about each change
Save|git commit -m "fix(cart): count bags once"|Without -m an editor opens
Add to the last commit|git commit --amend|Only while nobody else has it
Write the last message anew|git commit --amend -m "fix(cart): count bags once"|Only while nobody else has it
Make one commit out of three|git reset --soft HEAD~3|Squash: then git commit once
Take a file out of the choice|git restore --staged shop.js|The changes stay
Rename a file|git mv old.js new.js|
Forget a file, but keep it on disk|git rm --cached .env|Then put it into .gitignore
# Look
The history, short|git log --oneline --graph --all|With all branches
History of one file|git log -p --follow shop.js|Also before it was renamed
Who wrote which line|git blame shop.js|-L 10,20 for some lines only
One commit|git show a1b2c3d|
Find a commit by a word in the code|git log -S "makeTea"|When it came or went
Find a commit by its message|git log --grep "cart"|
Search in all files|git grep "makeTea"|
Compare two branches|git diff main...feature/teapot|Three dots: only what the branch has added
Which commit broke it|git bisect start|Then git bisect bad and git bisect good a1b2c3d
# Undo
!Throw away changes in a file|git restore shop.js|They are gone for good
!Throw away all changes|git reset --hard|New files stay
!Delete new files|git clean -fd|Look first with git clean -nd
Take back a commit that others have|git revert a1b2c3d|Makes a new commit that undoes it
Undo the last commit, keep the work|git reset --soft HEAD~1|Only while nobody else has it
!Undo the last commit and its work|git reset --hard HEAD~1|git reflog can still find it for a while
Bring back a file from another commit|git restore --source a1b2c3d shop.js|
Find something you lost|git reflog|Every place you have been in the last weeks
# Branches
All branches|git branch -a|-vv shows what they follow
New branch|git switch -c feature/teapot|
Change branch|git switch main|git switch - goes back
Rename this branch|git branch -m new-name|
Delete a branch that is merged|git branch -d feature/teapot|
!Delete a branch in any case|git branch -D feature/teapot|
Bring a branch in|git merge feature/teapot|git merge --abort stops it
Put your commits on top of main|git rebase main|git rebase --abort stops it
Go on after a conflict|git merge --continue|First repair the parts between <<<<<<< and >>>>>>> and git add the files. In a rebase: git rebase --continue
Take over one commit|git cherry-pick a1b2c3d|
Two branches at once, in two folders|git worktree add ../hotfix main|
# Others
Fetch what is new|git fetch --prune|Changes nothing in your files
Fetch and bring in|git pull --rebase|Your commits on top
Send|git push|
Send a new branch|git push -u origin feature/teapot|
!Send after a rebase|git push --force-with-lease|Stops if somebody else has sent something
!Delete a branch on the server|git push origin --delete feature/teapot|
Which servers|git remote -v|
Change the address|git remote set-url origin https://example.com/new.git|
Fetch the submodules too|git submodule update --init --recursive|git clone --recurse-submodules does it at once
# Put aside
Put changes aside|git stash push -m "half a teapot"|-u takes new files along
What is aside|git stash list|
Take it back|git stash pop|
!Throw it away|git stash drop|
# Tags
Mark a version|git tag -a v1.4.0 -m "Version 1.4.0"|
Send all tags|git push --tags|
Delete a tag|git tag -d v1.4.0|On the server: git push origin --delete v1.4.0`);

export const VIM = read(`# Get out
Save and quit|:wq|Also ZZ or :x
!Quit without saving|:q!|Also ZQ
Save|:w|
Back to commands|Esc|Whenever the keys do odd things
Save a file that needs root|:w !sudo tee %|
# Write
Before the cursor|i|I at the start of the line
After the cursor|a|A at the end of the line
New line below|o|O above
Replace one letter|r|R writes over what is there
Undo|u|Ctrl+R does it again
Do the last thing again|.|
Record keys and play them|qa q @a|A macro: qa begins, q ends, @a plays it, @@ once more
# Move
Left, down, up, right|h j k l|The arrows work too
Next word|w|b back, e to its end
Start and end of the line|0 $|^ to the first letter
Start and end of the file|gg G|
To line 42|42G|Also :42
Half a page|Ctrl+D Ctrl+U|Ctrl+F and Ctrl+B a whole one
To the next x in this line|fx|; goes on to the next
To the other bracket|%|
Next empty line|}|{ back
Back to where you were|Ctrl+O|Ctrl+I forward
# Cut, copy, change
Delete a line|dd|3dd deletes three
Delete to the end of the line|D|C and write on
Delete a word|dw|diw the whole one under the cursor
Change a word|ciw|
Change what is in quotes|ci"|Also ci( ci{ cit
Copy a line|yy|3yy copies three
Paste behind|p|P in front
Join the next line|J|
Move lines in and out|>> <<|== lets Vim decide
Capitals and small letters|~|gUiw makes a whole word large
# Choose
Letters|v|Then move
Lines|V|
A block|Ctrl+V|I writes in front of every line, then Esc
To the clipboard|"+y|"+p pastes from it
Everything|ggVG|Select all
# Search and replace
Search|/tea|n on, N back
Search the word under the cursor|*|# backwards
Replace in the whole file|:%s/tea/coffee/g|With gc it asks each time
Replace in chosen lines|:'<,'>s/tea/coffee/g|Vim writes the start itself
Take the marks away|:noh|
Delete all lines with a word|:g/tea/d|:v/tea/d all without it
# Files and windows
Open|:e shop.js|:e! loads it again
Next open file|:bn|:bp back, :ls the list
Split|:sp :vs|Ctrl+W and an arrow changes over
New tab|:tabnew|gt to the next
Line numbers|:set nu|:set nonu without
Paste without odd indents|:set paste|Then :set nopaste
Run a command|:!ls|`);

export const SQL = read(`# Read
Everything|SELECT * FROM orders;|
Some columns|SELECT id, name AS guest FROM orders;|
Only some rows|SELECT * FROM orders WHERE total > 100 AND state = 'open';|
One of several values|WHERE state IN ('open', 'paid')|NOT IN finds nothing when a NULL is in the list
Between|WHERE day BETWEEN '2026-01-01' AND '2026-12-31'|Both ends belong to it
Part of a text|WHERE name LIKE 'A%'|% is anything, _ is one sign
Empty|WHERE paid_at IS NULL|= NULL is never true
In order|ORDER BY total DESC, name|
The first ten|LIMIT 10 OFFSET 20|SQL Server: OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY
Without doubles|SELECT DISTINCT city FROM guests;|
Today|WHERE day = CURRENT_DATE|CURRENT_TIMESTAMP has the time as well
The last seven days|WHERE day >= CURRENT_DATE - INTERVAL '7 days'|MySQL: INTERVAL 7 DAY. SQLite: date('now', '-7 days')
A few by chance|SELECT * FROM teas ORDER BY RANDOM() LIMIT 5;|Random rows. MySQL: RAND()
Texts put together|SELECT first ¦¦ ' ' ¦¦ last FROM guests;|Concat. MySQL and SQL Server: CONCAT(first, ' ', last)
# Count and group
How many|SELECT COUNT(*) FROM orders;|COUNT(name) leaves out NULL
By group|SELECT city, COUNT(*) FROM guests GROUP BY city;|
Only large groups|GROUP BY city HAVING COUNT(*) > 5|WHERE is before the groups, HAVING after them
Sums|SELECT SUM(total), AVG(total), MIN(total), MAX(total) FROM orders;|
Two counts at once|SUM(CASE WHEN state = 'open' THEN 1 ELSE 0 END)|
Doubles|SELECT mail, COUNT(*) FROM guests GROUP BY mail HAVING COUNT(*) > 1;|
# Join tables
Only pairs|SELECT * FROM orders o JOIN guests g ON g.id = o.guest_id;|
All on the left|FROM guests g LEFT JOIN orders o ON o.guest_id = g.id|NULL where there is no partner
Those without a partner|LEFT JOIN orders o ON o.guest_id = g.id WHERE o.id IS NULL|
Lists under each other|SELECT name FROM guests UNION ALL SELECT name FROM staff;|UNION alone removes doubles
Is there one|WHERE EXISTS (SELECT 1 FROM orders o WHERE o.guest_id = g.id)|
# Change
Add|INSERT INTO teas (name, bags) VALUES ('Assam', 20), ('Darjeeling', 10);|
Change|UPDATE teas SET bags = bags - 1 WHERE id = 7;|Without WHERE it changes every row
!Delete|DELETE FROM teas WHERE id = 7;|Without WHERE it deletes every row
Add or change, PostgreSQL and SQLite|INSERT INTO teas (id, bags) VALUES (7, 5) ON CONFLICT (id) DO UPDATE SET bags = excluded.bags;|
Add or change, MySQL|INSERT INTO teas (id, bags) VALUES (7, 5) ON DUPLICATE KEY UPDATE bags = VALUES(bags);|
!Delete the doubles|DELETE FROM guests WHERE id NOT IN (SELECT MIN(id) FROM guests GROUP BY mail);|Duplicates: keeps the oldest of each. MySQL wants one more SELECT around the inner part
All or nothing|BEGIN; UPDATE …; UPDATE …; COMMIT;|ROLLBACK takes it all back
# Tables
New|CREATE TABLE teas (id INTEGER PRIMARY KEY, name TEXT NOT NULL, bags INTEGER DEFAULT 0);|
New column|ALTER TABLE teas ADD COLUMN origin TEXT;|SQL Server: without the word COLUMN
Belongs to another table|guest_id INTEGER REFERENCES guests (id) ON DELETE CASCADE|MySQL up to 8 wants FOREIGN KEY (guest_id) in a line of its own
Faster search|CREATE INDEX orders_guest ON orders (guest_id);|
!Empty a table|TRUNCATE TABLE teas;|SQLite: DELETE FROM teas;
!Remove a table|DROP TABLE IF EXISTS teas;|
How will it be found|EXPLAIN SELECT * FROM orders WHERE guest_id = 7;|
# Further
More than the average|SELECT * FROM orders WHERE total > (SELECT AVG(total) FROM orders);|A query inside of a query, a subquery
Keep a query under a name|CREATE VIEW paid_orders AS SELECT * FROM orders WHERE state = 'paid';|A view. Read it like a table
A value out of JSON|SELECT data->>'name' FROM orders;|PostgreSQL, SQLite and MySQL. MySQL writes '$.name'
Give a query a name|WITH big AS (SELECT * FROM orders WHERE total > 100) SELECT * FROM big;|
Number the rows|ROW_NUMBER() OVER (PARTITION BY guest_id ORDER BY day DESC)|1 is the newest of each guest
Running sum|SUM(total) OVER (ORDER BY day)|
The row before|LAG(total) OVER (ORDER BY day)|LEAD for the next one
Instead of NULL|COALESCE(name, 'Guest')|
Cases|CASE WHEN bags = 0 THEN 'sold out' WHEN bags < 5 THEN 'few' ELSE 'enough' END|`);
