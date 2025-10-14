// models/VlogCategoryModel.js
import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const VlogCategory = sequelize.define("vlog_categories", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    // description: {
    //     type: DataTypes.TEXT,
    //     allowNull: true
    // }
}, {
    timestamps: true,
    tableName: "vlog_categories"
});

export default VlogCategory;
