// middleware/auth.js

function ensureAuthenticated(req, res, next) {
  if (!req.session || !req.session.user) {
    console.log(req.session.user)
    return res.redirect('/');
  }
}

function ensureRole(role) {
  return (req, res, next) => {
    if (req.session && req.session.user && req.session.user.Role === role) {
      return next();
    }

    return res.send(`<script>
      alert("Access Denied Role, Please Login");
      window.location.href='/';
      </script>`);
  };
}

module.exports = {
  ensureAuthenticated,
  ensureRole
};
