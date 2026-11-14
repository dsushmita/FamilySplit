import BalanceCard from "../components/BalanceCard";
import GroupCard from "../components/GroupCard";
import ExpenseCard from "../components/ExpenseCard";
import Navbar from "../components/Navbar";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchGroups, type Group } from "../services/group.service";


function Dashboard() {
   const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true);
const [error, setError] = useState("");


  
  // Sample balance data
  const toPay = 100;
  const toReceive = 350;
  const netBalance = toReceive - toPay;

  // Sample expenses
  const expenses = [
    {
      id: 1,
      title: "Groceries",
      group: "Family Expenses",
      paidBy: "You",
      amount: 120,
      date: "28 Oct 2026",
    },
    {
      id: 2,
      title: "Electricity Bill",
      group: "Sydney Housemates",
      paidBy: "Bharat",
      amount: 180,
      date: "26 Oct 2026",
    },
    {
      id: 3,
      title: "Restaurant",
      group: "Gold Coast Trip",
      paidBy: "You",
      amount: 95,
      date: "24 Oct 2026",
    },
  ];
// Because fetchGroups() is asynchronous, we create an async function inside the effect. The effect callback itself should not be declared async.
  //useffect syntax is it contain callback function containing the code to execute , with or without dependies
  useEffect(() => {
    //it run code after reacts renders your components such as fetching data from an API

    const loadGroups = async() => {
      
      try {
        const token = sessionStorage.getItem("token")
         if (!token) {
        setError("Please log in first.");
        return;
         }
        
        const data = await fetchGroups(token); //React waits for the API request to finish before using its result
        setGroups(data);//This updates your React state with the groups returned from PostgreSQL, causing the Dashboard to render the new data


        
      } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load groups."
      );
    } finally {
      setLoading(false);
    }
    }
    void loadGroups(); //Defining a function doesn't execute it. This line actually calls the function. void indicates that we're intentionally not awaiting its returned Promise at that location.
  
}, [])


  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navbarpp */}
      <Navbar />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Dashboard Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>

            <p className="mt-2 text-gray-600">
              Manage your family expenses in one place.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              to="/groups/create"
              className="rounded-lg border border-purple-600 bg-white px-4 py-2 font-medium text-purple-600 hover:bg-purple-50"
            >
              + Create Group
            </Link>
            <Link
              to="/expenses/create"
              className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
            >
              + Add Expense
            </Link>
          </div>
        </div>

        {/* Balance Cards */}
        {/* Balance Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <BalanceCard
            title="Net Balance"
            amount={netBalance}
            description="Your overall balance"
            color={netBalance >= 0 ? "text-green-600" : "text-red-500"}
          />

          <BalanceCard
            title="To Pay"
            amount={toPay}
            description="Money you need to pay"
            color="text-red-500"
          />

          <BalanceCard
            title="To Receive"
            amount={toReceive}
            description="Money others need to pay you"
            color="text-green-600"
          />
        </div>
        {/* Groups and Expenses */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* My Groups Section */}
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">My Groups</h3>

              <Link
                to="/groups"
                className="text-sm font-medium text-purple-600 hover:underline"
              >
                View All
              </Link>
            </div>

            <div className="space-y-4">
              {groups.map((group) => (
                <GroupCard
                  key={group.id}
                  name={group.name}
                  members={group.members}
                  balance={group.balance}
                />
              ))}
            </div>
          </section>

          {/* Recent Expenses Section */}
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Recent Expenses
              </h3>

              <Link
                to="/expenses"
                className="text-sm font-medium text-purple-600 hover:underline"
              >
                View All
              </Link>
            </div>

            <div className="space-y-4">
              {expenses.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  title={expense.title}
                  group={expense.group}
                  paidBy={expense.paidBy}
                  amount={expense.amount}
                  date={expense.date}
                />
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="mt-10 text-center text-sm text-gray-400">
          FamilySplit — Split expenses, stay connected.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;


/**
 * useState	useEffect
Stores data in a component	Synchronises with external systems
Updating state triggers a render	Runs after rendering according to dependencies
Example: storing groups	Example: fetching groups from an API
 */

/**
 * 
 * Yes! sessionStorage is already built into the browser. You don't need to install or import anything to use it.

And importantly, your backend does not save the JWT in sessionStorage. Your React frontend does.

Let's understand this using your FamilySplit project.
1. What is sessionStorage?
sessionStorage is a built-in browser API that stores data as key-value pairs.

Think of it as a small storage box inside your browser tab.

For example:
sessionStorage.setItem("name", "Susmita");


The browser stores:
Key	Value
name	Susmita

You can retrieve it later:
sessionStorage.getItem("name");

Result:
Susmita


2. What are setItem() and getItem()?
Both are predefined methods of the browser's Web Storage API.
Method	Purpose	Example
setItem()	Save a value	sessionStorage.setItem("name", "Susmita")
getItem()	Retrieve a value	sessionStorage.getItem("name")
removeItem()	Delete one value	sessionStorage.removeItem("name")
clear()	Delete all values	sessionStorage.clear()
 */



/**
 * 
 * . How does it work in your FamilySplit Login?
Let's follow the exact flow.
1. User logs in from React

2. Express verifies email and password

3. Backend generates JWT and sends it to React

4. React saves JWT using setItem()

5. Dashboard retrieves JWT using getItem()
 */



/**
 * 
 * In your Login.tsx
const result = await loginUser({
  email,
  password,
});

// Save the token in the browser.
sessionStorage.setItem("token", result.token);


Here:
- "token" is the key you chose.
- result.token is the JWT returned by Express.
- setItem() stores the token in the browser.
In your Dashboard.tsx
const token = sessionStorage.getItem("token");


Here:
- getItem("token") searches for the key "token".
- If found, it returns the stored JWT as a string.
- If not found, it returns null.
Now you can use the token:
if (token) {
  const groups = await fetchGroups(token);
  setGroups(groups);
}
 */

// most important one


/**
 * 
 * . When should you use each method?
setItem() — when you want to save something
// After successful login
sessionStorage.setItem("token", result.token);


getItem() — when you need something already saved
// When Dashboard needs the token
const token = sessionStorage.getItem("token");


removeItem() — when you want to delete something
// When the user logs out
sessionStorage.removeItem("token");


5. Where can you see sessionStorage in Chrome?
1. Open your FamilySplit application.
2. Right-click and select Inspect.
3. Open the Application tab.
4. Expand Session Storage.
5. Select http://localhost:5173.
You should see a key named token after logging in.

You can also check whether it exists in the Console without displaying the actual JWT:
sessionStorage.getItem("token") !== null


Expected result: true.
6. Does sessionStorage save data permanently?
No. It normally survives page refreshes but is cleared when the tab's session ends. Some browsers may restore it when reopening a previous session.

Also, sessionStorage is accessible to JavaScript, so sensitive tokens can be exposed if malicious scripts run in your application. It's convenient for learning JWT authentication, but HttpOnly cookies are generally a better choice for production authentication.
Remember these three lines
// LOGIN: Save token
sessionStorage.setItem("token", result.token);

// DASHBOARD: Retrieve token
const token = sessionStorage.getItem("token");

// LOGOUT: Remove token
sessionStorage.removeItem("token");


One important distinction: The backend generates and verifies the JWT. React decides where to store it and sends it back to the backend when calling protected APIs.
 */


/**
 * 
 * We save the JWT token so the user doesn't have to enter their email and password every time they access a protected feature in FamilySplit.
1. What happens when you log in?
const result = await loginUser({
  email,
  password,
});

sessionStorage.setItem("token", result.token);


Your backend checks the email and password, generates a JWT, and sends it to React.

React saves that JWT in the browser.
2. Why do we need it later?
Imagine you log in and open your FamilySplit Dashboard.

Your Dashboard needs to retrieve your groups from PostgreSQL.

The backend needs to know which user is requesting those groups.

Here's the process:
Login

Backend verifies your password and returns JWT

React saves JWT

sessionStorage.setItem("token", result.token)

Dashboard requests groups

Sends saved JWT to backend

Backend verifies JWT

Identifies user and returns their groups


3. What if we don't save the token?
Suppose you log in successfully but don't save the JWT.

When you navigate to Dashboard, the Login component may unmount and its local data will be lost.

Then this code:
const token = sessionStorage.getItem("token");


Returns:
null


And your backend rejects the protected request:
{
  "message": "Access denied. Token required"
}


4. How does the Dashboard use it?
const token = sessionStorage.getItem("token");

if (token) {
  const groups = await fetchGroups(token);
  setGroups(groups);
}


Your fetchGroups() function sends:
headers: {
  Authorization: `Bearer ${token}`,
}


Your Express authentication middleware verifies the JWT and identifies the logged-in user.

Important: Saving the token doesn't make it permanently valid. Your current JWT expires after one hour. Also, sessionStorage is just one storage option; production applications often use secure HttpOnly cookies instead.
Simple way to remember
- Password: Used to prove who you are when logging in.
- JWT: Used to authenticate your later API requests.
- sessionStorage: Temporarily keeps the JWT available to your React application.
So in FamilySplit, we save the JWT because Login and Dashboard are separate pages, but both need to work with the same authenticated user session.
 */

/*

loadGroups();       // Calls the function and returns a Promise
void loadGroups();  // Calls the function and discards the returned Promise
void does not stop the function, cancel the API request, or make it run faster.
React expects the useEffect callback to return either nothing or a cleanup function, not a Promise.
This keeps the effect callback synchronous while allowing the inner function to perform asynchronous work.

We often write void loadGroups() to make it clear that we're intentionally not awaiting the Promise. Some TypeScript ESLint configurations also prefer this style
  */ 