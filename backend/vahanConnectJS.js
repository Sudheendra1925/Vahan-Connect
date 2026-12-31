
require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();
const QRCode = require('qrcode');



const multer = require('multer');
const crypto = require('crypto')
const fs = require('fs');
const cors = require('cors');
const bcrypt = require('bcrypt');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
// const cookieParser = require('cookie-parser');
const session = require('express-session');
// const nodemailer = require('nodemailer');
const db = require("./config/db");
const { ensureAuthenticated, ensureRole } = require("./middleware/auth");


/////////////////////////////Use/////////////////////////////////////////////////////////////////////////
app.use(cors())
app.use(express.urlencoded({ extended: true })); // for form data
app.use(express.json()); // for JSON data
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
// app.use(flash());

// app.use('/images', express.static(path.join(__dirname, 'public','images')));




0
//////////////////////////SESSION , Authentication////////////////////////////////

app.use(session({
  secret: 'vahanConnectSecret', // change this before going live
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,  // prevents JavaScript from reading the cookie
    secure: false,   // send cookie over both HTTP and HTTPS
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 8 // 8 hours
  }
}));

/////////////////////////////////////////////////////////////////////////////////////////


// =================================================================
// 3. UNIVERSAL MULTER UPLOAD CONFIGURATION
// =================================================================



app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user,done)=>{
    done(null,user.userId);
});

passport.deserializeUser(async(userId,done)=>{

    try{

        const [users] = await db.query(
            'SELECT * FROM users WHERE userId=?',
            [userId]
        );

        done(null,users[0]);

    }catch(err){

        done(err,null);
    }

});

passport.use(
    new GoogleStrategy(
      {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
},

        async(accessToken,refreshToken,profile,done)=>{

            try{

                const email =
                    profile.emails[0].value;

                const name =
                    profile.displayName;

                const [users] =
                    await db.query(
                        'SELECT * FROM users WHERE email=?',
                        [email]
                    );

                if(users.length > 0){

                    return done(null,users[0]);
                }

                const userId =
                    'USR' + Date.now();

                await db.query(
                    `
                    INSERT INTO users
                    (
                        userId,
                        userName,
                        email,
                        createdAt,
                        updatedAt
                    )
                    VALUES
                    (
                        ?,?,?,NOW(),NOW()
                    )
                    `,
                    [
                        userId,
                        name,
                        email
                    ]
                );

                const [newUser] =
                    await db.query(
                        'SELECT * FROM users WHERE userId=?',
                        [userId]
                    );

                done(null,newUser[0]);

            }catch(error){

                done(error,null);
            }
        }
    )
);


////////////////////////////////////////////////////


const generateSmallId = (prefix) => {
    const id = crypto.randomBytes(3).toString('hex');
    return `${prefix}-${id}`;
};




app.use('/uploads',express.static(path.join(__dirname,'uploads')))

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
  next();
});

//Rendering Pages///////////////
app.get('/loginPage',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/login.html'));
})
app.get('/signupPage',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/signup.html'));
})
app.get('/',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/home.html'));
})
app.get('/addEntryPage',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/addEntry.html'));
})
app.get('/eventPage',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/event.html'));
})

app.get('/addEventPage',(req,res)=>{
   res.sendFile(path.join(__dirname, '../frontend/addEvent.html'));
})


/* ================= ROUTES ================= */

// app.post('/signup', async (req, res) => {

//     try {

//         const userId = generateSmallId('USE');



//         const { userName, email, phoneNumber, password } = req.body;



//         const hashedPassword = await bcrypt.hash(password, 10);



//         const sql = `

//             INSERT INTO users

//             (userId, userName, email, phoneNumber, password, createdAt, updatedAt)

//             VALUES (?, ?, ?, ?, ?, NOW(), NOW())

//         `;



//         await db.query(sql, [

//             userId,

//             userName,

//             email,

//             phoneNumber,

//             hashedPassword

//         ]);



//         return res.json({

//             success: true,

//             message: 'User registered successfully',

//             userId

//         });



//     } catch (err) {

//         console.error(err);



//         return res.status(500).json({

//             success: false,

//             message: 'Signup failed'

//         });

//     }

// });



// app.post('/login', async (req, res) => {

//     try {

//         const { email, password } = req.body;



//         const [results] = await db.query(

//             'SELECT userId, email, password FROM users WHERE email = ?',

//             [email]

//         );



//         if (results.length === 0) {

//             return res.status(401).json({

//                 success: false,

//                 message: 'Invalid credentials'

//             });

//         }



//         const user = results[0];



//         const match = await bcrypt.compare(

//             password,

//             user.password

//         );



//         if (!match) {

//             return res.status(401).json({

//                 success: false,

//                 message: 'Invalid credentials'

//             });

//         }



//         req.session.user = {

//             userId: user.userId,

//             email: user.email

//         };



//         return res.json({

//             success: true,

//             message: 'Login successful',

//             userId: user.userId

//         });



//     } catch (err) {

//         console.error(err);



//         return res.status(500).json({

//             success: false,

//             message: 'Server error'

//         });

//     }

// });

app.get('/logout',(req,res)=>{

  req.session.destroy((err) => {
        if (err) {
          return res.send('Error logging out');
        }});
    res.redirect('/')

})


app.get('/myEvents', async (req, res) => {

    if (!req.session.user) {
        return res.status(401).json([]);
    }

    const { userId } = req.session.user;

    const [results] = await db.query(
        'SELECT * FROM events WHERE userId = ?',
        [userId]
    );

    res.json(results);
});

app.post('/addEvent', async (req, res) => {

    try {

        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'Please login first'
            });
        }

        const { eventName, eventHost, eventStart, eventEnd } = req.body;

        const userId = req.session.user.userId;
        const eventId = generateSmallId('EVT');

        // URL that QR should open
        // const eventUrl = `${req.protocol}://vahanConnect.sipss.in/eventPage?eventId=${eventId}`;
        
          const eventUrl = `${req.protocol}://vahanConnect.sipss.in/addEntryPage?eventId=${eventId}`;


if (!fs.existsSync(path.join(__dirname, 'uploads', 'qr'))) {
    fs.mkdirSync(path.join(__dirname, 'uploads', 'qr'), { recursive: true });
}
        // QR image path
        const qrFileName = `${eventId}.png`;
        const qrFolder = path.join(__dirname, 'uploads', 'qr');
        const qrFullPath = path.join(qrFolder, qrFileName);


        // Generate QR
        await QRCode.toFile(qrFullPath, eventUrl, {
            width: 300,
            margin: 2
        });

        // Save relative path in DB
        const qrImagePath = `/uploads/qr/${qrFileName}`;

        await db.query(
            `INSERT INTO events
            (
                eventId,
                userId,
                eventName,
                eventHost,
                eventStart,
                eventEnd,
                noOfVehiclesEntered,
                noOfVehiclesLeft,
                qrImagePath,
                createdAt,
                updatedAt
            )
            VALUES
            (
                ?, ?, ?, ?, ?, ?,
                0, 0, ?,
                NOW(), NOW()
            )`,
            [
                eventId,
                userId,
                eventName,
                eventHost,
                eventStart,
                eventEnd,
                qrImagePath
            ]
        );

        return res.json({
            success: true,
            message: 'Event created successfully',
            eventId,
            qrImagePath,
            eventUrl
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            success: false,
            message: 'Unable to create event'
        });
    }
});



app.get('/eventEntries', async (req, res) => {

    try {

        const { eventId } = req.query;

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: 'Event ID is required'
            });
        }

        const [eventEntries] = await db.query(
            'SELECT * FROM eventEntries WHERE eventId = ?',
            [eventId]
        );

        return res.json(eventEntries);

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
});

app.get('/event/:eventId', async (req, res) => {

    const { eventId } = req.params;

    const [events] = await db.query(
        'SELECT * FROM events WHERE eventId = ?',
        [eventId]
    );

    if (events.length === 0) {
        return res.status(404).send('Event Not Found');
    }
   
   res.send(events[0])
});

app.get('/session', (req, res) => {

    if (!req.session.user) {
        return res.json({
            loggedIn: false
        });
    }

    res.json({
        loggedIn: true,
        userId: req.session.user.userId,
        email: req.session.user.email,
        phoneNumber: req.session.user.phoneNumber
    });
});


app.post('/addEntry', async (req, res) => {

    try {

        const entryId = generateSmallId('ENT');

        const {
            eventId,
            userName,
            vehicleNumber,
            phoneNumber
        } = req.body;
console.log(eventId,userName,vehicleNumber,phoneNumber)
        await db.query(
            `INSERT INTO eventEntries
            (
                entryId,
                eventId,
                vehicleNumber,
                phoneNumber,
                userName,
                entryTime,
                exitTime
            )
            VALUES
            (
                ?, ?, ?, ?, ?,
                NOW(),
                NULL
            )`,
            [
                entryId,
                eventId,
                vehicleNumber,
                phoneNumber,
                userName
            ]
        );

        await db.query(
            `UPDATE events
             SET noOfVehiclesEntered =
                 noOfVehiclesEntered + 1
             WHERE eventId = ?`,
            [eventId]
        );

        return res.json({
            success: true,
            message: 'Entry Added Successfully',
            entryId
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            success: false,
            message: 'Unable to add entry'
        });

    }

});



app.get('/api/download-qr/:eventId', (req, res) => {

    const { eventId } = req.params;

    const filePath = path.join(
        __dirname,
        'uploads',
        'qr',
        `${eventId}.png`
    );

    res.download(filePath, `${eventId}-QR.png`);
});

app.delete('/deleteEvent/:eventId', async (req, res) => {

    try {

        const eventId = req.params.eventId;

        await db.query(
            'DELETE FROM Events WHERE eventId = ?',
            [eventId]
        );

        res.json({
            success: true,
            message: 'Event deleted successfully'
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Unable to delete event'
        });
    }
});

/////////////////////////////////////////////////////////////////Googole
app.get('/auth/google', (req, res, next) => {
   
    console.log("Auth route hit");

    const middleware = passport.authenticate('google', {
        scope: ['profile', 'email']
    });

    middleware(req, res, (err) => {
        console.log(err);
        next(err);
    });
});





app.get('/auth/google/callback',

    passport.authenticate(
        'google',
        {
            failureRedirect:'/loginPage'
        }
    ),

    (req,res)=>{

        req.session.user = {
            userId:req.user.userId,
            email:req.user.email
        };

        res.redirect('/');
    }
);

/////////////////////////////////////////////////////////////////////

app.use((req, res) => {
    res.status(404).send(`
        <html>
        <body style="font-family:Arial;text-align:center;padding-top:40px;">
            <h2>404 - Page not found</h2>
            <p>Please login to continue.</p>
            <p>Redirecting in 3 seconds...</p>
        </body>
        </html>
    `);
});

const PORT = process.env.PORT || 1101;


app.listen(PORT, () => {
  console.log(`Server Started Successfully at port ${PORT}`);
});


