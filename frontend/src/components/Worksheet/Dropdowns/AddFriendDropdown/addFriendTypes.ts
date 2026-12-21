import type { NetId } from '../../../../queries/graphql-types';

export interface OptionType {
  value: NetId;
  label: string;
  type: 'searchResult' | 'incomingRequest';
}
