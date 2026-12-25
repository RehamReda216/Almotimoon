import { ApprovalStatus, OrderStatus } from '../../libs/models/api.models';
import { BadgeTone } from '../shared/dash-utils';

/** Order status → dash-badge tone. */
export const ORDER_TONES: Record<OrderStatus, BadgeTone> = {
  pending: 'gold',
  accepted: 'green',
  preparing: 'blue',
  ready: 'green',
  picked_up: 'gray',
  completed: 'green',
  cancelled: 'red',
};

export const APPROVAL_TONES: Record<ApprovalStatus, BadgeTone> = {
  pending: 'gold',
  approved: 'green',
  rejected: 'red',
};
