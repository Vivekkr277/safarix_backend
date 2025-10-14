import { DataTypes } from "sequelize";

import sequelize from "../../DB_Connection/MySql_Connnet.js";

const City = sequelize.define("City", {
  code: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM("mountain", "beach", "desert", "spiritual", "honeymoon", "other"),
    allowNull: false,
    defaultValue: "other"
  }
});

export default City;
