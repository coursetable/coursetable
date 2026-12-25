import type express from 'express';
import asyncHandler from 'express-async-handler';

import { authTether } from './tether.auth.js';
import { getFriends, getWishlist, getWorksheet } from './tether.handlers.js';

export default (app: express.Express): void => {
  app.use('/api/tether', authTether);
  app.get('/api/tether/friends', asyncHandler(getFriends));
  app.get('/api/tether/worksheet', asyncHandler(getWorksheet));
  app.get('/api/tether/wishlist', asyncHandler(getWishlist));
};
