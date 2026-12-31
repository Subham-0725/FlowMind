export const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      authenticated: true,
      userId: req.authUserId,
    },
  });
};
