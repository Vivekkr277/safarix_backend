// // models/VlogModel.js
// import { DataTypes } from "sequelize";
// import sequelize from "../../DB_Connection/MySql_Connnet.js";
// import VlogCategory from "./VlogCategory_Model.js";

// const VlogModel = sequelize.define("vlogs", {
//     id: {
//         type: DataTypes.INTEGER,
//         autoIncrement: true,
//         primaryKey: true,
//     },
//     title: {
//         type: DataTypes.STRING,
//         allowNull: false,
//     },
//     heading: {
//         type: DataTypes.STRING,
//         allowNull: false,
//     },
//     description: {
//         type: DataTypes.TEXT,
//         allowNull: false,
//     },
//     image: {
//         type: DataTypes.STRING,
//         allowNull: false,
//     },
//     category_id: {
//         type: DataTypes.INTEGER,
//         allowNull: false,
//         references: {
//             model: VlogCategory,
//             key: "id",
//         }
//     }
// }, {
//     timestamps: true,
//     tableName: "vlogs"
// });

// // Associations
// VlogModel.belongsTo(VlogCategory, { foreignKey: "category_id", as: "category" });
// VlogCategory.hasMany(VlogModel, { foreignKey: "category_id", as: "vlogs" });

// export default VlogModel;
