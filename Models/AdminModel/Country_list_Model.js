import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const CountryList = sequelize.define("country_list", {
     countryCode: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
     },
     countryName: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: true
});

export default CountryList;
