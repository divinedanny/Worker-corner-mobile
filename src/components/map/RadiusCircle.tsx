/**
 * WorkersCorner - RadiusCircle Component
 * Shows search radius as semi-transparent circle on the map
 */

import React from 'react';
import {Circle} from 'react-native-maps';
import {Colors} from '@constants/colors';

interface RadiusCircleProps {
  center: {
    latitude: number;
    longitude: number;
  };
  radius: number; // in kilometers
}

const RadiusCircle: React.FC<RadiusCircleProps> = ({center, radius}) => {
  const radiusInMeters = radius * 1000;

  return (
    <Circle
      center={center}
      radius={radiusInMeters}
      strokeWidth={2}
      strokeColor={`${Colors.light.primary}50`}
      fillColor={`${Colors.light.primary}12`}
    />
  );
};

export default React.memo(RadiusCircle);
