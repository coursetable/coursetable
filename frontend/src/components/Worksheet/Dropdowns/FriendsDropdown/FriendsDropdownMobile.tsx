import { DropdownButton, Dropdown } from 'react-bootstrap';
import type { NetId } from '../../../../queries/graphql-types';
import type { Option } from '../../../../search/searchTypes';
import { useStore } from '../../../../store';
import { PeopleYaleMoji } from '../../../YaleMoji/PeopleYaleMoji';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the FriendsDropdown components.
import styles from './FriendsDropdown.module.css';

function FriendsDropdownMobile({
  options,
  viewedPerson,
}: {
  readonly options: Option<NetId | 'me'>[];
  readonly viewedPerson: Option<NetId> | null;
}) {
  const changeViewedPerson = useStore((state) => state.changeViewedPerson);
  return (
    <DropdownButton
      variant="primary"
      title={viewedPerson?.label ?? "Friends' worksheets"}
      onSelect={(p) => {
        if (p) changeViewedPerson(p as NetId | 'me');
      }}
    >
      {[{ value: 'me', label: 'Me' }, ...options].map(({ value, label }) => (
        <Dropdown.Item
          key={value}
          eventKey={value}
          className="d-flex"
          // Styling if this is the current person
          style={{
            backgroundColor:
              value === (viewedPerson?.value ?? 'me')
                ? 'var(--color-primary)'
                : '',
          }}
        >
          <div className={styles.friendIdentity}>
            {value !== 'me' && <PeopleYaleMoji netId={value} name={label} />}
            <span>{label}</span>
          </div>
        </Dropdown.Item>
      ))}
    </DropdownButton>
  );
}

export default FriendsDropdownMobile;
