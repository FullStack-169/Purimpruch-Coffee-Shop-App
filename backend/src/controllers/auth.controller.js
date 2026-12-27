// src/controllers/auth.controller.js

export function createAuthController(authService, config) {
  const cookieOptions = () => ({
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: config.sessionTtlHours * 3600 * 1000,
    path: '/',
  });

  return {
    async register(req, res) {
      const { user, token } = await authService.register(req.body);
      res.cookie(config.cookieName, token, cookieOptions());
      res.status(201).json({ data: user });
    },

    async login(req, res) {
      const { user, token } = await authService.login(req.body);
      res.cookie(config.cookieName, token, cookieOptions());
      res.status(200).json({ data: user });
    },

    async logout(req, res) {
      await authService.logout(req.sessionToken);
      res.clearCookie(config.cookieName, { path: '/' });
      res.status(204).end();
    },

    async me(req, res) {
      res.status(200).json({ data: req.user });
    },
  };
}
