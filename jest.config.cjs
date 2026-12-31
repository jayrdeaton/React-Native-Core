module.exports = require('@infinitetoken/jest-config/react-native')({
  // The real react-native is Flow source Jest can't load here, and only useSettledWindowDimensions and useBackButton import it.
  moduleNameMapper: {
    '^react-native$': '<rootDir>/src/__mocks__/react-native.ts'
  }
})
